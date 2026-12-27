# torica.me リニューアル Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 作ったもの一覧を主役にし、アバターが作品を紹介する個人サイトへ torica.me を作り替える。

**Architecture:** Astroの静的1ページのまま、データ（`src/data`）、判定と取り込み（`src/lib`）、表示（`src/components`）に分ける。作品一覧は選ばれた行を `work:select` イベントで知らせ、ステージがそれを受けて画像・動画・アバターを切り替える。許可待ちの作品は開発サーバーでだけ表示し、ビルド結果には含めない。

**Tech Stack:** Astro 5、Tailwind 3（baseのみ使用）、TypeScript、Node標準のテスト機能（`node --test`、Node 22.18以上）、素材変換に Python 3 + Pillow と ffmpeg

設計書：`docs/superpowers/specs/2026-12-27-site-renewal-design.md`

## Global Constraints

- 作業ブランチは `renewal/editorial`。プッシュや `master` への合流は、ユーザーの依頼があるまで行わない
- 新しいnpmパッケージは追加しない
- 配色：ivory `#ECE9E2`、mist `#F7F4EE`、ink `#1A1A1A`、red `#E0493E`、gold `#B58B2A`、navy `#434669`
- 書体は Figtree と M PLUS 1p
- PCは1024px以上で左右2分割（約63：37）、1023px以下は縦1列
- コピーは「ひとくちサイズの便利を。」、応援ボタンは「ひとくち応援」（「する」は付けない）
- SNSの順番：GitHub、booth、note、YouTube、X、mixi2
- 「＋」の項目に区切り線を引かない。SKILLS / TOOLS と STRENGTH FINDER の中身に縁を付けない
- `/old_portfolio/`、`app-ads.txt`、ページの題名・説明・OGPは変更しない
- アバターの原画、動画の原本は変更しない。`/Users/torica/ai/` の外のファイルには触れない
- `.superpowers/` はコミットしない。`git add` は必ずファイルを指定する
- コミット末尾に `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>` を付ける

## File Structure

| ファイル | 役割 |
|---|---|
| `scripts/build-avatar-assets.py` | アバターと文鳥の画像を作る |
| `src/data/works.ts` | 作品のデータ。並び順がそのまま表示順 |
| `src/data/profile.ts` / `links.ts` / `likes.ts` | プロフィール、リンク、好きなもの（likesは変更なし） |
| `src/lib/works.ts` | 公開する作品の絞り込みと、流す動画の選択 |
| `src/lib/note-feed.ts` | noteのRSSの取得と読み取り |
| `src/lib/work-selection.ts` | 一覧とステージをつなぐイベントの型 |
| `src/components/GenreIcon.astro` | ジャンルのアイコン4種 |
| `src/components/WorksList.astro` | 作品一覧と、行の選択 |
| `src/components/NoteFeed.astro` | noteの新着 |
| `src/components/Avatar.astro` | 待機と紹介のアバター。VRMへ替えるときはここだけを替える |
| `src/components/Stage.astro` | アバターと画像・動画の舞台 |
| `src/components/Profile.astro` | コピー、紹介文、SNS、ボタン、「＋」の項目 |
| `src/components/LikesPanel.astro` | LIKESのマスと説明 |
| `src/components/Opening.astro` | 開いたときの演出 |
| `src/pages/index.astro` / `src/styles/global.css` | ページの組み立てと共通の見た目 |
| `tests/unit/*.test.ts` / `tests/build/output.test.ts` | 判定のテスト、ビルド結果のテスト |

---

### Task 1: 素材と作品データ

**Files:**
- Create: `scripts/build-avatar-assets.py`, `src/lib/works.ts`, `tests/unit/works.test.ts`
- Create（変換結果）: `public/avatar/*.webp`, `public/works/*-movie.mp4`, `public/works/rokumeirock.jpg`, `public/works/twipip.png`
- Modify: `src/data/works.ts`, `package.json`, `public/works/{haisuke,moppyon,old}.mp4`

**Interfaces:**
- Produces: `type Work`, `type Genre`, `type WorkVideo`, `works: Work[]`（`src/data/works.ts`）
- Produces: `getVisibleWorks(works: Work[], options: { includePending: boolean }): Work[]`、`pickVideo(work: Work): WorkVideo | null`（`src/lib/works.ts`）

- [ ] **Step 1: 変更前にビルドが通ることを確かめる**

Run: `git branch --show-current && npm run build`
Expected: `renewal/editorial` と表示され、ビルドがエラー0件で終わる

- [ ] **Step 2: アバターの変換スクリプトを書く**

ファイル: `scripts/build-avatar-assets.py`

```python
"""アバターと文鳥の画像を public/avatar に作る。原画は読むだけで変更しない。

使い方: python3 scripts/build-avatar-assets.py <透過済み素材のフォルダー> <文鳥のPNG>
"""

import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageSequence

HEIGHT = 720
OUT = Path(__file__).resolve().parent.parent / "public" / "avatar"


def convert_avatar(source: Path, name: str) -> None:
    frames, times = [], []
    for frame in ImageSequence.Iterator(Image.open(source)):
        frame.load()
        times.append(frame.info.get("duration", 83))
        frames.append(frame.convert("RGBA"))
    size = (round(frames[0].width * HEIGHT / frames[0].height), HEIGHT)
    frames = [frame.resize(size, Image.LANCZOS) for frame in frames]
    # 1コマおきに間引き、表示時間は2コマ分を足して速さを保つ
    picked = frames[::2]
    durations = [sum(times[i : i + 2]) for i in range(0, len(times), 2)]
    picked[0].save(
        OUT / f"{name}.webp",
        save_all=True,
        append_images=picked[1:],
        duration=durations,
        loop=0,
        quality=60,
        method=4,
    )
    frames[0].save(OUT / f"{name}-still.webp", quality=82, method=6)


def convert_buncho(source: Path) -> None:
    red, green, blue = Image.open(source).convert("RGB").split()
    other = ImageChops.lighter(red, blue)
    table = [255 - max(0, min(255, round((i - 12) * 255 / 58))) for i in range(256)]
    alpha = ImageChops.subtract(green, other).point(table)
    image = Image.merge("RGBA", (red, ImageChops.darker(green, other), blue, alpha))
    image = image.crop(alpha.point(lambda v: 255 if v > 60 else 0).getbbox())
    image.thumbnail((640, 640), Image.LANCZOS)
    image.save(OUT / "buncho.webp", quality=88, method=6)


if __name__ == "__main__":
    materials, buncho = Path(sys.argv[1]), Path(sys.argv[2])
    OUT.mkdir(parents=True, exist_ok=True)
    convert_avatar(materials / "a8b.png", "idle")
    convert_avatar(materials / "a4b.png", "present")
    convert_buncho(buncho)
```

- [ ] **Step 3: 素材を変換して配置する**

`a8b.png` と `a4b.png` は、拡張子がpngでも中身は透過済みのアニメーションWebPである。

```bash
M=.superpowers/brainstorm/44644-1798377436/content
python3 scripts/build-avatar-assets.py "$M" "/Users/torica/ai/トリカキャラデザ/1212_2/poyon.png"
for w in haisuke fukuyomi tsuibami; do cp "$M/mv-$w.mp4" "public/works/$w-movie.mp4"; done
cp "$M/yt-AGIX0W1o6y4.jpg" public/works/rokumeirock.jpg
cp "$M/twipip.png" public/works/twipip.png
T=$(mktemp -d)
for w in haisuke moppyon old; do
  ffmpeg -v error -y -i "public/works/$w.mp4" -an -vf "scale=960:-2" -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -movflags +faststart "$T/$w.mp4" && cp "$T/$w.mp4" "public/works/$w.mp4"
done
ls -la public/avatar public/works
```

Expected: `idle.webp` 約1.7MB、`present.webp` 約0.6MB、`buncho.webp` 約20KB、キャプチャ3本がどれも1MB未満

- [ ] **Step 4: 失敗するテストを書く**

ファイル: `tests/unit/works.test.ts`

```ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { works, type Work } from "../../src/data/works.ts";
import { getVisibleWorks, pickVideo } from "../../src/lib/works.ts";

const base: Work = {
  slug: "sample",
  title: "見本",
  genres: ["web"],
  kind: "Webサイト",
  summary: "説明",
  color: "#000000",
  textColor: "light",
  imageSrc: "/works/sample.png",
  href: "https://example.com/",
  published: true,
};
const movie = { src: "/movie.mp4", orientation: "portrait" } as const;
const capture = { src: "/capture.mp4", orientation: "landscape" } as const;

test("紹介ムービーをキャプチャより優先する", () => {
  assert.deepEqual(pickVideo({ ...base, movie, capture }), movie);
  assert.deepEqual(pickVideo({ ...base, capture }), capture);
  assert.equal(pickVideo(base), null);
});

test("許可待ちの作品とリンクを、別々に隠す", () => {
  const extraLink = { label: "ムービー", href: "https://example.com/m", published: false };
  const list: Work[] = [{ ...base, extraLink }, { ...base, slug: "pending", published: false }];

  const visible = getVisibleWorks(list, { includePending: false });
  assert.deepEqual(visible.map((work) => work.slug), ["sample"]);
  assert.equal(visible[0].extraLink, undefined);

  const all = getVisibleWorks(list, { includePending: true });
  assert.equal(all.length, 2);
  assert.deepEqual(all[0].extraLink, extraLink);
});

test("作品が決めた順に並ぶ", () => {
  assert.deepEqual(works.map((work) => work.title), [
    "はいすけ",
    "ふくよみクローゼット",
    "ついばみルーティン",
    "ロクメイロック",
    "Voyager",
    "うみとゆとりと",
    "もっぴょんタイマー",
    "TwiPiP",
    "ポートフォリオ 2022-2023",
  ]);
});
```

`package.json` の `scripts` に2行を追加する。

```json
    "test": "node --test \"tests/unit/*.test.ts\"",
    "test:build": "node --test \"tests/build/*.test.ts\"",
```

- [ ] **Step 5: テストが失敗することを確かめる**

Run: `npm test`
Expected: FAIL（`src/lib/works.ts` が見つからない）

- [ ] **Step 6: 作品データと判定を書く**

許可待ちの2作品の画像は、手元に保存せずYouTubeのサムネイルURLを指定する。ビルド結果には含まれない。

ファイル: `src/data/works.ts`

```ts
export type Genre = "app" | "web" | "words" | "video";

export type WorkVideo = {
  src: string;
  orientation: "portrait" | "landscape";
};

export type WorkExtraLink = {
  label: string;
  href: string;
  /** false の間は、開発サーバーでだけ表示する */
  published: boolean;
};

export type Work = {
  slug: string;
  title: string;
  genres: Genre[];
  kind: string;
  summary: string;
  /** 選ばれたときの背景色 */
  color: string;
  /** 背景色の上の文字。light は白、dark は黒 */
  textColor: "light" | "dark";
  imageSrc: string;
  /** 紹介ムービー。キャプチャより優先して流す */
  movie?: WorkVideo;
  /** 画面のキャプチャ。紹介ムービーがないときに流す */
  capture?: WorkVideo;
  href: string;
  /** false の間は、開発サーバーでだけ表示する */
  published: boolean;
  extraLink?: WorkExtraLink;
};

/** 書いた順に表示する */
export const works: Work[] = [
  {
    slug: "haisuke",
    title: "はいすけ",
    genres: ["web"],
    kind: "Webツール",
    summary: "配信スケジュールの画像をブラウザで作成",
    color: "#5C5F97",
    textColor: "light",
    imageSrc: "/works/haisuke.png",
    movie: { src: "/works/haisuke-movie.mp4", orientation: "portrait" },
    capture: { src: "/works/haisuke.mp4", orientation: "landscape" },
    href: "https://haisuke.torica.me/",
    published: true,
  },
  {
    slug: "fukuyomi",
    title: "ふくよみクローゼット",
    genres: ["app"],
    kind: "iPhoneアプリ",
    summary: "あの日と同じ気温の服がわかる記録アプリ",
    color: "#1876A8",
    textColor: "light",
    imageSrc: "/works/fukuyomi.jpg",
    movie: { src: "/works/fukuyomi-movie.mp4", orientation: "portrait" },
    href: "https://app.torica.me/fukuyomi/",
    published: true,
  },
  {
    slug: "tsuibami",
    title: "ついばみルーティン",
    genres: ["app"],
    kind: "iPhoneアプリ",
    summary: "調子に合わせて、毎日の支度をひとつずつ",
    color: "#4F7A4A",
    textColor: "light",
    imageSrc: "/works/tsuibami.jpg",
    movie: { src: "/works/tsuibami-movie.mp4", orientation: "portrait" },
    href: "https://app.torica.me/tsuibami/",
    published: true,
  },
  {
    slug: "rokumeirock",
    title: "ロクメイロック",
    genres: ["words", "video"],
    kind: "作詞・MV制作",
    summary: "池崎エリィ",
    color: "#F6CF2E",
    textColor: "dark",
    imageSrc: "/works/rokumeirock.jpg",
    href: "https://www.youtube.com/watch?v=AGIX0W1o6y4",
    published: true,
  },
  {
    slug: "voyager",
    title: "Voyager",
    genres: ["words"],
    kind: "作詞",
    summary: "ヴォイド レウァール",
    color: "#0E6F73",
    textColor: "light",
    imageSrc: "https://i.ytimg.com/vi/F05YN-Urjk4/hqdefault.jpg",
    href: "https://www.youtube.com/watch?v=F05YN-Urjk4",
    published: false,
  },
  {
    slug: "umi-to-yutori-to",
    title: "うみとゆとりと",
    genres: ["words"],
    kind: "作詞",
    summary: "碧海ゆとり",
    color: "#45CBDD",
    textColor: "dark",
    imageSrc: "https://i.ytimg.com/vi/1XzOGYO4LwA/hqdefault.jpg",
    href: "https://www.youtube.com/watch?v=1XzOGYO4LwA",
    published: false,
    extraLink: {
      label: "ファンムービー（作字）",
      href: "https://www.youtube.com/watch?v=2KhFIs2i5C4",
      published: false,
    },
  },
  {
    slug: "moppyon-timer",
    title: "もっぴょんタイマー",
    genres: ["app"],
    kind: "PCアプリ",
    summary: "もなかの鳴き声で休憩を知らせるタイマー",
    color: "#B93263",
    textColor: "light",
    imageSrc: "/works/moppyon.png",
    capture: { src: "/works/moppyon.mp4", orientation: "landscape" },
    href: "https://moppyon-timer.torica.me/",
    published: true,
  },
  {
    slug: "twipip",
    title: "TwiPiP",
    genres: ["web"],
    kind: "ブラウザ拡張",
    summary: "Twitchの配信を小窓で",
    color: "#7A3BEB",
    textColor: "light",
    imageSrc: "/works/twipip.png",
    href: "https://chromewebstore.google.com/detail/twipip/ajpfniobijokjiehohenlfanjcnklbjp",
    published: true,
  },
  {
    slug: "portfolio-2022-2023",
    title: "ポートフォリオ 2022-2023",
    genres: ["web"],
    kind: "Webサイト",
    summary: "ひとつ前のポートフォリオ",
    color: "#2F4A8A",
    textColor: "light",
    imageSrc: "/works/old.png",
    capture: { src: "/works/old.mp4", orientation: "landscape" },
    href: "/old_portfolio/index.html",
    published: true,
  },
];
```

ファイル: `src/lib/works.ts`

```ts
import type { Work, WorkVideo } from "../data/works";

/** 表示する作品だけを返す。includePending は開発サーバーでの確認用 */
export function getVisibleWorks(
  works: Work[],
  { includePending }: { includePending: boolean },
): Work[] {
  if (includePending) return works;
  return works
    .filter((work) => work.published)
    .map((work) => (work.extraLink?.published ? work : { ...work, extraLink: undefined }));
}

/** 紹介で流す動画。ムービー、キャプチャの順に選び、なければ null */
export function pickVideo(work: Work): WorkVideo | null {
  return work.movie ?? work.capture ?? null;
}
```

- [ ] **Step 7: テストが通ることを確かめる**

Run: `npm test`
Expected: 3件すべてPASS（この時点で現行の `WorkCard.astro` は型が合わなくなる。Task 3で置き換える）

- [ ] **Step 8: コミット**

```bash
git add scripts/build-avatar-assets.py src/data/works.ts src/lib/works.ts tests/unit/works.test.ts package.json public/avatar public/works
git commit -m "作品データと素材をリニューアル用に用意

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 2: noteの新着の取り込み

**Files:**
- Create: `src/lib/note-feed.ts`, `tests/unit/note-feed.test.ts`

**Interfaces:**
- Produces: `type NoteEntry = { title: string; href: string; date: string }`（日付は日本時間の `2026.12.21` 形式）
- Produces: `parseNoteFeed(xml: string, limit: number): NoteEntry[]`、`fetchNoteEntries(feedUrl: string, limit?: number): Promise<NoteEntry[]>`（失敗時は `[]`）

- [ ] **Step 1: 失敗するテストを書く**

ファイル: `tests/unit/note-feed.test.ts`

```ts
import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { fetchNoteEntries, parseNoteFeed } from "../../src/lib/note-feed.ts";

const item = (title: string, link: string, date: string) =>
  `<item><title>${title}</title><pubDate>${date}</pubDate><link>${link}</link></item>`;
const xml = `<rss><channel><title>TORICA</title><link>https://note.com/torica</link>${[
  item("A &amp; B", "https://note.com/torica/n/n1", "Mon, 21 Dec 2026 00:30:00 +0900"),
  item("<![CDATA[二つめ]]>", "https://note.com/torica/n/n2", "Mon, 14 Dec 2026 12:59:44 +0900"),
  item("別のサイト", "https://example.com/n3", "Sun, 13 Dec 2026 12:00:00 +0900"),
  item("日付なし", "https://note.com/torica/n/n4", "不明"),
  item("三つめ", "https://note.com/torica/n/n5", "Tue, 05 Nov 2024 18:43:40 +0900"),
].join("")}</channel></rss>`;

afterEach(() => mock.restoreAll());

test("記事を読み取り、noteの記事でないものと日付のないものは除く", () => {
  assert.deepEqual(parseNoteFeed(xml, 3), [
    { title: "A & B", href: "https://note.com/torica/n/n1", date: "2026.12.21" },
    { title: "二つめ", href: "https://note.com/torica/n/n2", date: "2026.12.14" },
    { title: "三つめ", href: "https://note.com/torica/n/n5", date: "2024.11.05" },
  ]);
});

test("件数を絞る", () => {
  assert.equal(parseNoteFeed(xml, 1).length, 1);
});

test("取得できないときは空の配列を返す", async () => {
  mock.method(console, "warn", () => {});
  mock.method(globalThis, "fetch", async () => {
    throw new Error("offline");
  });
  assert.deepEqual(await fetchNoteEntries("https://note.com/torica/rss"), []);

  mock.method(globalThis, "fetch", async () => new Response("", { status: 500 }));
  assert.deepEqual(await fetchNoteEntries("https://note.com/torica/rss"), []);
});
```

- [ ] **Step 2: テストが失敗することを確かめる**

Run: `npm test`
Expected: FAIL（`src/lib/note-feed.ts` が見つからない）

- [ ] **Step 3: 取り込みを書く**

ファイル: `src/lib/note-feed.ts`

```ts
export type NoteEntry = {
  title: string;
  href: string;
  /** 日本時間の日付。例: 2026.12.21 */
  date: string;
};

const entities: Record<string, string> = {
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&amp;": "&",
};

function readTag(item: string, tag: string): string {
  const raw = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1].trim() ?? "";
  const cdata = raw.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
  if (cdata) return cdata[1].trim();
  return raw.replace(/&(?:lt|gt|quot|#39|apos|amp);/g, (entity) => entities[entity]);
}

function formatDate(value: string): string | null {
  const time = Date.parse(value);
  if (Number.isNaN(time)) return null;
  // 日本時間にずらしてから、UTCとして日付を取り出す
  return new Date(time + 9 * 60 * 60 * 1000).toISOString().slice(0, 10).replaceAll("-", ".");
}

export function parseNoteFeed(xml: string, limit: number): NoteEntry[] {
  const entries: NoteEntry[] = [];
  for (const [, item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = readTag(item, "title");
    const href = readTag(item, "link");
    const date = formatDate(readTag(item, "pubDate"));
    if (title && date && href.startsWith("https://note.com/")) {
      entries.push({ title, href, date });
    }
    if (entries.length === limit) break;
  }
  return entries;
}

/** 取得に失敗してもビルドを止めず、空の配列を返す */
export async function fetchNoteEntries(feedUrl: string, limit = 3): Promise<NoteEntry[]> {
  try {
    const response = await fetch(feedUrl, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseNoteFeed(await response.text(), limit);
  } catch (error) {
    console.warn("noteの新着を取得できませんでした。欄を隠して続けます。", error);
    return [];
  }
}
```

- [ ] **Step 4: テストが通ることを確かめる**

Run: `npm test`
Expected: 6件すべてPASS

- [ ] **Step 5: コミット**

```bash
git add src/lib/note-feed.ts tests/unit/note-feed.test.ts
git commit -m "noteの新着をビルド時に取り込む処理を追加

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 3: 新しいページの組み立て

動きを付ける前の、読めて押せるページを作り、現行の部品を置き換える。

**Files:**
- Create: `src/components/{GenreIcon,WorksList,NoteFeed,Avatar,Stage,Profile,LikesPanel}.astro`, `tests/build/output.test.ts`
- Modify: `src/data/profile.ts`, `src/data/links.ts`, `src/pages/index.astro`, `src/styles/global.css`
- Delete: `src/components/{Accordion,Hero,LikeModal,LikesGrid,LinksCard,ProfileCard,ScrollPrompt,SocialIcon,WorkCard,WorksCarousel}.astro`

**Interfaces:**
- Consumes: Task 1 の `Work`、`getVisibleWorks`、`pickVideo`、Task 2 の `fetchNoteEntries`、`NoteEntry`
- Produces: 作品の行 `[data-work-row]`（`data-color`、`data-text-color`、`data-image`、`data-video`、`data-orientation` を持つ）、一覧 `[data-works-list]`、ステージ `[data-stage]` とその中の `[data-stage-image]`、`[data-stage-video]`、待機のアバター `[data-avatar-idle]`、右のスクロール領域 `[data-scroll-pane]`
- Produces: `html.js`（JavaScriptが使えるときに付く）

- [ ] **Step 1: ビルド結果のテストを書く**

ファイル: `tests/build/output.test.ts`

```ts
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { links } from "../../src/data/links.ts";
import { works } from "../../src/data/works.ts";

const html = readFileSync("dist/index.html", "utf8");
const shipped = readdirSync("dist", { recursive: true, encoding: "utf8" })
  .filter((path) => !path.startsWith("old_portfolio") && /\.(html|js|css)$/.test(path))
  .map((path) => readFileSync(`dist/${path}`, "utf8"))
  .join("\n");

test("公開する作品のリンクが、決めた順に並ぶ", () => {
  const positions = works
    .filter((work) => work.published)
    .map((work) => html.indexOf(`href="${work.href}"`));
  assert.ok(positions.every((position) => position >= 0));
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
});

test("許可待ちの作品とリンクが含まれない", () => {
  for (const work of works) {
    if (!work.published) {
      assert.ok(!shipped.includes(work.title), work.title);
      assert.ok(!shipped.includes(work.href), work.href);
      assert.ok(!shipped.includes(work.imageSrc), work.imageSrc);
    }
    if (work.extraLink && !work.extraLink.published) {
      assert.ok(!shipped.includes(work.extraLink.href), work.extraLink.href);
    }
  }
});

test("公開する作品の画像と動画がそろっている", () => {
  for (const work of works.filter((item) => item.published)) {
    for (const src of [work.imageSrc, work.movie?.src, work.capture?.src]) {
      if (src?.startsWith("/")) assert.ok(existsSync(`dist${src}`), src);
    }
  }
});

test("SNSが決めた順に並び、ボタンとコピーがある", () => {
  assert.deepEqual(links.map((link) => link.label), [
    "GitHub",
    "booth",
    "note",
    "YouTube",
    "X",
    "mixi2",
  ]);
  for (const text of ["ひとくちサイズの便利を。", "お問い合わせ", "ひとくち応援", "OFUSE"]) {
    assert.ok(html.includes(text), text);
  }
  assert.ok(!html.includes("ひとくち応援する"));
});

test("残すと決めたファイルがある", () => {
  assert.ok(existsSync("dist/old_portfolio/index.html"));
  assert.ok(existsSync("dist/app-ads.txt"));
});
```

- [ ] **Step 2: データを書き換える**

`src/data/profile.ts` は、`ProfileData` 型に `copy: string;` を加え、`intro` の最後の1文を外す。`sections` の中身は変えない。変更後の先頭部分：

```ts
export type ProfileSection = {
  title: string;
  items: string[];
};

export type ProfileData = {
  copy: string;
  name: string;
  intro: string;
  sections: ProfileSection[];
};

export const profile: ProfileData = {
  copy: "ひとくちサイズの便利を。",
  name: "TORICA",
  intro:
    "トリカ（別名義：いにし）\n道産子。文鳥と一緒に暮らしています。\n2017年からフリーランスとして活動中。デザインがちょっとわかるフロントエンドエンジニア／コーダー。自作ツール、ロゴ、イラスト、モーショングラフィック、作詞など、趣味でも色々つくります。",
```

`sections` の2項目にある `variant: "chips",` の行は削除する。

ファイル: `src/data/links.ts`

```ts
export type LinkItem = {
  label: string;
  href: string;
  /** 省略すると、名前を文字で表示する */
  iconSrc?: string;
  tone?: "dark";
};

/** 書いた順に表示する */
export const links: LinkItem[] = [
  { label: "GitHub", href: "https://github.com/ntrl0124", iconSrc: "/images/github-logo.svg" },
  { label: "booth", href: "https://torica.booth.pm/" },
  { label: "note", href: "https://note.com/torica" },
  { label: "YouTube", href: "https://www.youtube.com/@inishi--torica" },
  { label: "X", href: "https://x.com/torica124nishi", iconSrc: "/images/x-logo.svg", tone: "dark" },
  { label: "mixi2", href: "https://mixi.social/@nishi124", iconSrc: "/images/mixi2-logo.png" },
];

/** GoogleフォームのURL。公開前に必ず設定する（空の間、ボタンは表示されるが押しても移動しない） */
export const contactHref = "";

export const supportHref = "https://ofuse.me/torica124nishi";

export const noteFeedUrl = "https://note.com/torica/rss";
```

- [ ] **Step 3: 一覧の部品を書く**

ファイル: `src/components/GenreIcon.astro`

```astro
---
import type { Genre } from "../data/works";

interface Props {
  genre: Genre;
}

const { genre } = Astro.props;
const labels: Record<Genre, string> = {
  app: "アプリ",
  web: "Web",
  words: "ことば",
  video: "映像",
};
---

<svg
  viewBox="0 0 32 32"
  width="32"
  height="32"
  role="img"
  aria-label={labels[genre]}
  fill="none"
  stroke="currentColor"
  stroke-width="3"
  stroke-linecap="round"
  stroke-linejoin="round"
>
  {genre === "app" && <><rect x="8" y="3" width="16" height="26" rx="4" /><path d="M14 24h4" /></>}
  {genre === "web" && <><rect x="3" y="5" width="26" height="22" rx="3" /><path d="M3 12h26M8 8.5h.01M12 8.5h.01" /></>}
  {genre === "words" && <><path d="M4 5h24v17H15l-7 6v-6H4z" /><path d="M10 11h12M10 16h7" /></>}
  {genre === "video" && <><rect x="3" y="5" width="26" height="22" rx="4" /><path d="M13 11v10l8-5z" fill="currentColor" /></>}
</svg>
```

ファイル: `src/components/WorksList.astro`

```astro
---
import type { Work } from "../data/works";
import { pickVideo } from "../lib/works";
import GenreIcon from "./GenreIcon.astro";

interface Props {
  works: Work[];
}

const { works } = Astro.props;
---

<ul class="works" data-works-list aria-label="つくったもの">
  {
    works.map((work) => {
      const video = pickVideo(work);
      return (
        <li
          class="work"
          style={`--work-color:${work.color};--work-text:${work.textColor === "dark" ? "#1A1A1A" : "#fff"}`}
          data-work-row
          data-color={work.color}
          data-image={work.imageSrc}
          data-video={video?.src}
          data-orientation={video?.orientation}
        >
          <span class="work__icons">
            {work.genres.map((genre) => <GenreIcon genre={genre} />)}
          </span>
          <div class="work__text">
            <h2>
              <a class="work__link" href={work.href} target="_blank" rel="noopener noreferrer">
                {work.title}
              </a>
            </h2>
            <p>
              <b>{work.kind}</b>
              {work.summary}
            </p>
            {work.extraLink && (
              <a class="work__extra" href={work.extraLink.href} target="_blank" rel="noopener noreferrer">
                {work.extraLink.label}
              </a>
            )}
          </div>
          <img class="work__image" src={work.imageSrc} alt="" loading="lazy" decoding="async" />
        </li>
      );
    })
  }
</ul>

<style>
  .work {
    position: relative;
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) clamp(130px, 13vw, 200px);
    align-items: center;
    border-bottom: 2px solid var(--ink);
    transition:
      background-color 0.2s,
      color 0.2s;
  }
  .work__icons {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding-left: 16px;
  }
  .work__text {
    padding: 14px 20px 14px 12px;
    transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  h2 {
    font-size: clamp(24px, 2.7vw, 42px);
    font-weight: 900;
    line-height: 1.2;
    letter-spacing: -0.03em;
  }
  /* 行のどこを押しても、作品のリンクが開く */
  .work__link::after {
    content: "";
    position: absolute;
    inset: 0;
  }
  .work__link:focus-visible {
    outline: none;
  }
  .work:has(.work__link:focus-visible) {
    outline: 4px solid var(--ink);
    outline-offset: -6px;
  }
  p {
    margin-top: 5px;
    font-size: 13px;
    line-height: 1.55;
  }
  b {
    margin-right: 0.9em;
    font-weight: 700;
  }
  .work__extra {
    position: relative;
    z-index: 1;
    display: inline-block;
    margin-top: 4px;
    font-size: 12px;
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .work__image {
    width: 100%;
    height: 100%;
    aspect-ratio: 16 / 9;
    object-fit: cover;
    border-left: 2px solid var(--ink);
  }
  .work.is-selected {
    background: var(--work-color);
    color: var(--work-text);
  }
  .work.is-selected .work__text {
    transform: translateX(10px);
  }

  @media (max-width: 1023px) {
    .work {
      grid-template-columns: 48px minmax(0, 1fr) 32%;
    }
    .work__icons {
      padding-left: 10px;
    }
    .work__icons :global(svg) {
      width: 24px;
      height: 24px;
    }
    .work__text {
      padding: 12px 12px 12px 8px;
    }
    h2 {
      font-size: 21px;
    }
    p {
      font-size: 12px;
    }
    b {
      display: block;
    }
  }
</style>
```

ファイル: `src/components/NoteFeed.astro`

```astro
---
import type { NoteEntry } from "../lib/note-feed";

interface Props {
  entries: NoteEntry[];
}

const { entries } = Astro.props;
---

{
  entries.length > 0 && (
    <section class="note" aria-labelledby="note-heading">
      <h2 id="note-heading">note</h2>
      <ul>
        {entries.map((entry) => (
          <li>
            <a href={entry.href} target="_blank" rel="noopener noreferrer">
              <time datetime={entry.date.replaceAll(".", "-")}>{entry.date}</time>
              <span>{entry.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

<style>
  .note {
    padding: 28px 28px 48px;
  }
  h2 {
    margin-bottom: 8px;
    font-size: 22px;
    font-weight: 900;
  }
  a {
    display: flex;
    gap: 18px;
    padding: 10px 0;
    border-top: 1px solid var(--ink);
    font-size: 14px;
  }
  a:hover span {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  time {
    flex: none;
    font-variant-numeric: tabular-nums;
  }

  @media (max-width: 1023px) {
    .note {
      position: relative;
      z-index: 6;
      padding: 28px 18px 48px;
      background: var(--ivory);
    }
  }
</style>
```

- [ ] **Step 4: 右側の部品を書く**

ファイル: `src/components/Avatar.astro`

```astro
---
const poses = [
  { name: "idle", alt: "文鳥を抱えたトリカのアバター" },
  { name: "present", alt: "" },
];
---

{
  poses.map(({ name, alt }) => (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset={`/avatar/${name}-still.webp`} />
      <img
        class={`avatar avatar--${name}`}
        src={`/avatar/${name}.webp`}
        alt={alt}
        data-avatar-idle={name === "idle" ? "" : undefined}
      />
    </picture>
  ))
}

<style>
  .avatar {
    position: absolute;
    left: 50%;
    top: 5%;
    height: 118%;
    max-width: none;
    transform: translateX(-50%);
    transition: transform 0.34s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .avatar--present,
  :global([data-media]) .avatar--idle {
    visibility: hidden;
  }
  :global([data-media]) .avatar--present {
    visibility: visible;
  }
  :global([data-media="landscape"]) .avatar {
    transform: translate(-50%, 40%);
  }
  :global([data-media="portrait"]) .avatar {
    transform: translate(-82%, 16%);
  }

  @media (max-width: 1023px) {
    .avatar {
      top: 9%;
      left: 74%;
      height: 200%;
    }
    :global([data-media]) .avatar.avatar {
      transform: translate(-50%, 10%);
    }
  }
</style>
```

ファイル: `src/components/Stage.astro`

```astro
---
import Avatar from "./Avatar.astro";
---

<div class="stage" data-stage>
  <div class="media" aria-hidden="true">
    <img data-stage-image alt="" hidden />
    <video data-stage-video muted loop playsinline preload="none" tabindex="-1" hidden></video>
  </div>
  <Avatar />
</div>

<style>
  .stage {
    position: sticky;
    top: 0;
    height: 52vh;
    min-height: 380px;
    overflow: hidden;
    background: var(--stage-color, var(--red));
    border-bottom: 2px solid var(--ink);
    transition: background-color 0.2s;
  }
  .media {
    position: absolute;
    opacity: 0;
    transform: translateY(-16px);
    transition:
      opacity 0.18s,
      transform 0.3s;
  }
  .media > * {
    width: 100%;
    height: 100%;
    object-fit: cover;
    background: #fff;
    border: 2px solid var(--ink);
    border-radius: 10px;
  }
  .media > [hidden] {
    display: none;
  }
  .stage[data-media] .media {
    opacity: 1;
    transform: none;
  }
  .stage[data-media="landscape"] .media {
    top: 5%;
    right: 5%;
    left: 5%;
    max-height: 43%;
    margin: auto;
    aspect-ratio: 16 / 9;
  }
  .stage[data-media="portrait"] .media {
    top: 7%;
    right: 5%;
    height: 80%;
    aspect-ratio: 9 / 16;
  }

  @media (max-width: 1023px) {
    .stage {
      z-index: 5;
      flex: none;
      order: -1;
      height: 36vh;
      min-height: 250px;
    }
    .stage[data-media="landscape"] .media {
      top: 0;
      right: auto;
      bottom: 0;
      left: 4%;
      width: 55%;
      height: max-content;
      max-height: 90%;
      margin: auto 0;
    }
    .stage[data-media="portrait"] .media {
      top: 6%;
      right: auto;
      left: 12%;
      height: 88%;
    }
  }
</style>
```

ファイル: `src/components/LikesPanel.astro`

```astro
---
import type { LikeItem } from "../data/likes";

interface Props {
  likes: LikeItem[];
}

const { likes } = Astro.props;
---

<div class="likes" data-likes>
  <p class="likes__heading">LIKES<small>好きなもの</small></p>
  {
    likes.map((like) => (
      <button type="button" data-like={like.id} aria-haspopup="dialog">
        <img src={like.imageSrc} alt="" style={like.tileImageStyle} loading="lazy" />
        <b>{like.title}</b>
      </button>
    ))
  }
  {
    likes.map((like) => (
      <div class="detail" data-like-detail={like.id} role="dialog" aria-label={like.title} hidden>
        <img src={like.imageSrc} alt="" loading="lazy" />
        <div>
          <strong>{like.title}</strong>
          <p>{like.description}</p>
        </div>
        <button type="button" data-like-close>閉じる</button>
      </div>
    ))
  }
</div>

<script>
  const root = document.querySelector<HTMLElement>("[data-likes]");

  if (root) {
    let opener: HTMLElement | null = null;

    const close = () => {
      const detail = root.querySelector<HTMLElement>("[data-like-detail]:not([hidden])");
      if (!detail) return;
      detail.hidden = true;
      opener?.focus();
    };

    root.addEventListener("click", (event) => {
      const button = (event.target as Element).closest<HTMLElement>("button");
      if (!button) return;
      if (button.hasAttribute("data-like-close")) {
        close();
        return;
      }
      const detail = root.querySelector<HTMLElement>(`[data-like-detail="${button.dataset.like}"]`);
      if (!detail) return;
      opener = button;
      detail.hidden = false;
      detail.querySelector<HTMLElement>("[data-like-close]")?.focus();
    });

    root.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
  }
</script>

<style>
  .likes {
    position: relative;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;
  }
  .likes__heading {
    display: grid;
    place-content: center;
    text-align: center;
    font-size: 22px;
    font-weight: 900;
    line-height: 1.3;
  }
  small {
    font-size: 13px;
    font-weight: 500;
  }
  [data-like] {
    position: relative;
    aspect-ratio: 1;
    overflow: hidden;
    background: #fff;
    border-radius: 6px;
  }
  [data-like] img {
    position: absolute;
    max-width: none;
    transition: transform 0.25s;
  }
  [data-like]:hover img {
    transform: scale(1.06);
  }
  b {
    position: absolute;
    bottom: 7px;
    left: 7px;
    padding: 5px 9px;
    background: var(--navy);
    border-radius: 99px;
    color: #fff;
    font-size: 12px;
    line-height: 1;
  }
  .detail {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    gap: 22px;
    padding: 24px;
    background: var(--mist);
    border-radius: 6px;
    color: var(--ink);
  }
  .detail[hidden] {
    display: none;
  }
  .detail img {
    width: 38%;
    max-height: 100%;
    object-fit: contain;
  }
  strong {
    display: block;
    margin-bottom: 6px;
    font-size: 26px;
    font-weight: 900;
    line-height: 1.3;
  }
  .detail p {
    font-size: 14px;
  }
  [data-like-close] {
    position: absolute;
    top: 10px;
    right: 10px;
    padding: 6px 13px;
    background: var(--ink);
    border-radius: 99px;
    color: #fff;
    font-size: 12px;
    font-weight: 700;
  }
</style>
```

ファイル: `src/components/Profile.astro`

```astro
---
import type { LikeItem } from "../data/likes";
import type { LinkItem } from "../data/links";
import type { ProfileData } from "../data/profile";
import LikesPanel from "./LikesPanel.astro";

interface Props {
  profile: ProfileData;
  links: LinkItem[];
  likes: LikeItem[];
  contactHref: string;
  supportHref: string;
}

const { profile, links, likes, contactHref, supportHref } = Astro.props;
const likesIndex = profile.sections.length;
---

<section class="profile" aria-labelledby="profile-name">
  <p class="copy">{profile.copy}</p>
  <h2 id="profile-name">{profile.name}</h2>
  <p class="intro">{profile.intro}</p>

  <ul class="links" aria-label="SNS">
    {
      links.map((link) => (
        <li>
          <a
            class:list={["link", { "link--icon": link.iconSrc, "link--dark": link.tone === "dark" }]}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {link.iconSrc ? <img src={link.iconSrc} alt={link.label} /> : link.label}
          </a>
        </li>
      ))
    }
  </ul>

  <div class="actions">
    <a class="action action--contact" href={contactHref || undefined} target="_blank" rel="noopener noreferrer">
      お問い合わせ
    </a>
    <a class="action action--support" href={supportHref} target="_blank" rel="noopener noreferrer">
      ひとくち応援<small>OFUSE</small>
    </a>
  </div>

  <div class="more" data-more>
    {
      profile.sections.map((section, index) => (
        <>
          <button type="button" aria-expanded="false" aria-controls={`more-${index}`}>
            <i aria-hidden="true">＋</i>
            {section.title}
          </button>
          <div class="panel" id={`more-${index}`}>
            <ul class="words">
              {section.items.map((item) => <li>{item}</li>)}
            </ul>
          </div>
        </>
      ))
    }
    <button type="button" aria-expanded="false" aria-controls={`more-${likesIndex}`}>
      <i aria-hidden="true">＋</i>LIKES
    </button>
    <div class="panel" id={`more-${likesIndex}`}>
      <LikesPanel likes={likes} />
    </div>
  </div>

  <p class="copyright"><small>&copy; 2026 TORICA／INISHI</small></p>
</section>

<script>
  const buttons = [...document.querySelectorAll<HTMLButtonElement>("[data-more] > button")];
  const panelOf = (button: HTMLButtonElement) =>
    document.getElementById(button.getAttribute("aria-controls") ?? "");

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const willOpen = button.getAttribute("aria-expanded") !== "true";
      for (const other of buttons) {
        const open = other === button && willOpen;
        other.setAttribute("aria-expanded", String(open));
        panelOf(other)?.classList.toggle("is-open", open);
      }
      if (willOpen) {
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        panelOf(button)?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
      }
    });
  }
</script>

<style>
  .profile {
    position: relative;
    z-index: 2;
    min-height: 48vh;
    padding: 22px 28px 28px;
    background: var(--navy);
    color: #fff;
  }
  .copy {
    font-size: clamp(20px, 1.9vw, 28px);
    font-weight: 800;
    line-height: 1.4;
  }
  h2 {
    margin: 10px 0 6px;
    font-size: 20px;
    font-weight: 900;
    line-height: 1.2;
  }
  .intro {
    font-size: 14.5px;
    line-height: 1.75;
    white-space: pre-line;
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
  }
  .link {
    display: grid;
    place-items: center;
    min-width: 44px;
    height: 44px;
    padding: 0 15px;
    background: #fff;
    border-radius: 22px;
    color: var(--ink);
    font-size: 13px;
    font-weight: 700;
    transition: transform 0.2s;
  }
  .link:hover {
    transform: translateY(-3px);
  }
  .link--icon {
    padding: 0;
  }
  .link--dark {
    background: var(--ink);
  }
  .link img {
    width: 24px;
    height: 24px;
    object-fit: contain;
  }
  .actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 14px;
  }
  .action {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 50px;
    border: 2px solid var(--ink);
    font-size: 15px;
    font-weight: 700;
    transition: transform 0.2s;
  }
  .action:hover {
    transform: translateY(-3px);
  }
  .action--contact {
    background: #fff;
    color: var(--ink);
  }
  .action--support {
    background: var(--red);
    color: #fff;
  }
  .action small {
    font-size: 11px;
  }
  .more {
    display: grid;
    grid-template-columns: repeat(3, auto);
    justify-content: space-between;
    margin-top: 12px;
  }
  .more > button {
    display: flex;
    align-items: center;
    gap: 6px;
    order: 1;
    min-height: 44px;
    font-size: 13px;
    font-weight: 900;
    transition: color 0.15s;
  }
  .more > button:hover,
  .more > button[aria-expanded="true"] {
    color: #ffd76a;
  }
  .more i {
    font-size: 18px;
    font-style: normal;
    line-height: 1;
    transition: transform 0.2s;
  }
  .more > button[aria-expanded="true"] i {
    transform: rotate(45deg);
  }
  .panel {
    grid-column: 1 / -1;
    order: 2;
    padding: 10px 0 14px;
  }
  /* JavaScriptが動かないときは、最初から開いておく */
  :global(html.js) .panel:not(.is-open) {
    display: none;
  }
  .words {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
    font-size: 14px;
  }
  .copyright {
    margin-top: 18px;
    font-size: 14px;
  }

  @media (max-width: 1023px) {
    .profile {
      z-index: 6;
      padding: 26px 18px 40px;
      border-top: 2px solid var(--ink);
    }
    .copy {
      font-size: 24px;
    }
    .more {
      display: flex;
      flex-direction: column;
      margin-top: 18px;
    }
    .more > button {
      flex-direction: row-reverse;
      justify-content: space-between;
      font-size: 15px;
    }
    .more > button,
    .panel {
      order: 0;
    }
  }
</style>
```

- [ ] **Step 5: ページと共通の見た目を置き換える**

ファイル: `src/styles/global.css`

```css
@tailwind base;

:root {
  color-scheme: light;
  --ivory: #ece9e2;
  --mist: #f7f4ee;
  --ink: #1a1a1a;
  --red: #e0493e;
  --gold: #b58b2a;
  --navy: #434669;
}

body {
  background: var(--ivory);
  color: var(--ink);
  font-family: "Figtree", "M PLUS 1p", "Hiragino Sans", sans-serif;
  font-weight: 500;
  line-height: 1.7;
  -webkit-font-smoothing: antialiased;
}

:focus-visible {
  outline: 3px solid var(--gold);
  outline-offset: 2px;
}

::selection {
  background: rgba(224, 73, 62, 0.25);
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    transition: none !important;
    animation: none !important;
  }
}
```

`src/pages/index.astro` は、frontmatterのimportとデータを次のように替える。`siteTitle`、`siteDescription`、`siteUrl`、`canonicalUrl`、`ogImageUrl` の5行はそのまま残し、`navLinks` は消す。`<head>` 内は、`animate.css` の `<link>` を消し、フォントの指定に `900` を足し、`is:inline` の `<script>` を加える。完成形：

ファイル: `src/pages/index.astro`

```astro
---
import NoteFeed from "../components/NoteFeed.astro";
import Profile from "../components/Profile.astro";
import Stage from "../components/Stage.astro";
import WorksList from "../components/WorksList.astro";
import { likes } from "../data/likes";
import { contactHref, links, noteFeedUrl, supportHref } from "../data/links";
import { profile } from "../data/profile";
import { works } from "../data/works";
import { fetchNoteEntries } from "../lib/note-feed";
import { getVisibleWorks } from "../lib/works";
import "../styles/global.css";

const siteTitle = "TORICA";
const siteDescription = "つくることが好きな道産子フリーランス、TORICAのサイトです。Webサイト・イラスト・ロゴ・モーショングラフィック・自作ツールまで、幅広く制作しています。";
const siteUrl = Astro.site?.toString().replace(/\/$/, "") ?? "https://torica.me";
const canonicalUrl = `${siteUrl}/`;
const ogImageUrl = new URL("/images/main-visual.png", siteUrl).toString();

// 許可待ちの作品は、開発サーバーでだけ確認できる
const visibleWorks = getVisibleWorks(works, { includePending: import.meta.env.DEV });
const noteEntries = await fetchNoteEntries(noteFeedUrl);
---

<!doctype html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{siteTitle}</title>
    <meta name="description" content={siteDescription} />
    <meta name="theme-color" content="#ECE9E2" />
    <meta property="og:site_name" content={siteTitle} />
    <meta property="og:title" content={siteTitle} />
    <meta property="og:description" content={siteDescription} />
    <meta property="og:type" content="website" />
    <meta property="og:url" content={canonicalUrl} />
    <meta property="og:image" content={ogImageUrl} />
    <meta property="og:image:alt" content="TORICA のメインビジュアル" />
    <meta property="og:locale" content="ja_JP" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content={siteTitle} />
    <meta name="twitter:description" content={siteDescription} />
    <meta name="twitter:image" content={ogImageUrl} />
    <link rel="canonical" href={canonicalUrl} />
    <link rel="icon" href="/images/favicon.svg" type="image/svg+xml" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Figtree:wght@500;700;800;900&family=M+PLUS+1p:wght@400;500;700;800;900&display=swap"
      rel="stylesheet"
    />
    <script is:inline>
      document.documentElement.classList.add("js");
    </script>
  </head>
  <body>
    <div class="page">
      <main class="left">
        <header class="masthead">
          <h1><img src="/images/favicon.svg" alt="" />{siteTitle}</h1>
          <p>つくったもの</p>
        </header>
        <WorksList works={visibleWorks} />
        <NoteFeed entries={noteEntries} />
      </main>
      <aside class="right" data-scroll-pane aria-label="プロフィール">
        <Stage />
        <Profile
          profile={profile}
          links={links}
          likes={likes}
          contactHref={contactHref}
          supportHref={supportHref}
        />
      </aside>
    </div>
  </body>
</html>

<style>
  .page {
    display: grid;
    grid-template-columns: minmax(0, 1.72fr) minmax(340px, 1fr);
    height: 100vh;
  }
  .left,
  .right {
    overflow-y: auto;
    scrollbar-width: none;
  }
  .left {
    border-right: 2px solid var(--ink);
  }
  .right {
    background: var(--navy);
  }
  .masthead {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 20px 28px;
    border-bottom: 2px solid var(--ink);
  }
  h1 {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 30px;
    font-weight: 900;
    line-height: 1;
  }
  h1 img {
    height: 30px;
  }
  .masthead p {
    font-size: 13px;
    font-weight: 700;
  }

  @media (max-width: 1023px) {
    .page {
      display: flex;
      flex-direction: column;
      height: auto;
    }
    .left,
    .right {
      display: contents;
    }
    .masthead {
      order: -2;
      padding: 14px 18px;
    }
  }
</style>
```

- [ ] **Step 6: 使わなくなった部品を消す**

```bash
git rm src/components/{Accordion,Hero,LikeModal,LikesGrid,LinksCard,ProfileCard,ScrollPrompt,SocialIcon,WorkCard,WorksCarousel}.astro
```

`public/images/main-visual.png` はOGPで使うため残す。

- [ ] **Step 7: ビルドとテストを通す**

Run: `npm test && npm run build && npm run test:build`
Expected: 型エラー0件、すべてPASS

- [ ] **Step 8: 見た目を確かめる**

`npm run dev` で開き、1440×900と390×844で確認する。

- PC：左右が別々にスクロールし、プロフィールがステージに重なる
- 「＋」を押すと1つだけ開き、区切り線がない。LIKESのイラストを押すと説明が出て、Escで閉じる
- スマホ：ロゴ、ステージ、一覧、note、プロフィールの順。横にはみ出さない
- 開発サーバーではVoyagerとうみとゆとりとが見える

- [ ] **Step 9: コミット**

```bash
git add src/components src/data/profile.ts src/data/links.ts src/pages/index.astro src/styles/global.css tests/build/output.test.ts
git commit -m "作品一覧を主役にした新しいページへ置き換え

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 4: アバターが作品を紹介する動き

**Files:**
- Create: `src/lib/work-selection.ts`
- Modify: `src/components/WorksList.astro`, `src/components/Stage.astro`（どちらも `<style>` の直前に `<script>` を加える）

**Interfaces:**
- Consumes: Task 3 の `[data-work-row]`、`[data-works-list]`、`[data-stage]`、`[data-stage-image]`、`[data-stage-video]`、`[data-scroll-pane]`
- Produces: `WORK_SELECT_EVENT = "work:select"`、`type WorkSelection`、`announceSelection(selection: WorkSelection | null): void`、`onSelection(listener: (selection: WorkSelection | null) => void): void`
- Produces: ステージの `data-media="landscape" | "portrait"`（紹介中だけ付く）、行の `.is-selected`

- [ ] **Step 1: イベントの型を書く**

ファイル: `src/lib/work-selection.ts`

```ts
export const WORK_SELECT_EVENT = "work:select";

export type WorkSelection = {
  color: string;
  imageSrc: string;
  videoSrc: string | null;
  orientation: "portrait" | "landscape";
};

/** 選ばれた作品を知らせる。null は待機に戻る合図 */
export function announceSelection(selection: WorkSelection | null): void {
  document.dispatchEvent(new CustomEvent(WORK_SELECT_EVENT, { detail: selection }));
}

export function onSelection(listener: (selection: WorkSelection | null) => void): void {
  document.addEventListener(WORK_SELECT_EVENT, (event) => {
    listener((event as CustomEvent<WorkSelection | null>).detail);
  });
}
```

- [ ] **Step 2: 一覧に選択の処理を加える**

`src/components/WorksList.astro` の `<style>` の直前に入れる。

追記: `src/components/WorksList.astro`

```astro
<script>
  import { announceSelection } from "../lib/work-selection";

  const list = document.querySelector<HTMLElement>("[data-works-list]");
  const stage = document.querySelector<HTMLElement>("[data-stage]");
  const rows = [...document.querySelectorAll<HTMLElement>("[data-work-row]")];
  const narrow = matchMedia("(max-width: 1023px)");
  let current: HTMLElement | null = null;

  function select(row: HTMLElement | null) {
    if (row === current) return;
    current?.classList.remove("is-selected");
    row?.classList.add("is-selected");
    current = row;
    announceSelection(
      row && {
        color: row.dataset.color ?? "",
        imageSrc: row.dataset.image ?? "",
        videoSrc: row.dataset.video ?? null,
        orientation: row.dataset.orientation === "portrait" ? "portrait" : "landscape",
      },
    );
  }

  /** スマホでは、ステージのすぐ下に来た行を選ぶ */
  function selectByScroll() {
    if (!narrow.matches || !stage) return;
    const line = stage.getBoundingClientRect().bottom + 46;
    const row = rows.find((item) => {
      const box = item.getBoundingClientRect();
      return box.top <= line && box.bottom > line;
    });
    select(window.scrollY < 24 ? null : (row ?? null));
  }

  for (const row of rows) {
    row.addEventListener("mouseenter", () => {
      if (!narrow.matches) select(row);
    });
    row.addEventListener("focusin", () => {
      if (!narrow.matches) select(row);
    });
  }
  list?.addEventListener("mouseleave", () => {
    if (!narrow.matches) select(null);
  });
  list?.addEventListener("focusout", (event) => {
    if (!narrow.matches && !list.contains(event.relatedTarget as Node | null)) select(null);
  });
  narrow.addEventListener("change", () => select(null));
  window.addEventListener("scroll", selectByScroll, { passive: true });
</script>
```

- [ ] **Step 3: ステージに紹介の処理を加える**

`src/components/Stage.astro` の `<style>` の直前に入れる。

追記: `src/components/Stage.astro`

```astro
<script>
  import { onSelection, type WorkSelection } from "../lib/work-selection";

  const stage = document.querySelector<HTMLElement>("[data-stage]");
  const image = document.querySelector<HTMLImageElement>("[data-stage-image]");
  const video = document.querySelector<HTMLVideoElement>("[data-stage-video]");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 1023px)");

  if (stage && image && video) {
    let current: WorkSelection | null = null;

    const stopVideo = () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
      video.hidden = true;
    };

    const showImage = (selection: WorkSelection) => {
      stopVideo();
      image.src = selection.imageSrc;
      image.hidden = false;
      stage.dataset.media = "landscape";
    };

    const showVideo = (selection: WorkSelection, src: string) => {
      image.hidden = true;
      video.hidden = false;
      video.src = src;
      stage.dataset.media = selection.orientation;
      video.play().catch((error: DOMException) => {
        // 別の作品へ移ったときの中断は、失敗ではない
        if (error.name !== "AbortError" && current === selection) showImage(selection);
      });
    };

    onSelection((selection) => {
      current = selection;
      if (!selection) {
        stopVideo();
        delete stage.dataset.media;
        stage.style.removeProperty("--stage-color");
        return;
      }
      stage.style.setProperty("--stage-color", selection.color);
      if (!narrow.matches) {
        stage
          .closest("[data-scroll-pane]")
          ?.scrollTo({ top: 0, behavior: reduced.matches ? "auto" : "smooth" });
      }
      if (selection.videoSrc && !reduced.matches) showVideo(selection, selection.videoSrc);
      else showImage(selection);
    });
  }
</script>
```

- [ ] **Step 4: ビルドとテストを通す**

Run: `npm test && npm run build && npm run test:build`
Expected: 型エラー0件、すべてPASS

- [ ] **Step 5: 動きを確かめる**

`npm run dev` で確認する。

- 1440×900：9件すべてで、行とステージが同じ色になる。はいすけ、ふくよみ、ついばみは縦のムービー、もっぴょんタイマーとポートフォリオは横のキャプチャ、ほかは画像が出る
- 右を下までスクロールしてから行に触れると、先頭に戻る。一覧から離れると待機に戻る
- Tabキーだけで行を移動でき、紹介も切り替わる
- 最初に開いた時点で、ネットワークにmp4の読み込みがない
- `haisuke-movie.mp4` の読み込みを失敗させると、画像に切り替わる
- 390×844：スクロールで紹介が切り替わり、一番上に戻ると待機になる
- 動きを減らす設定：動画が流れず、アバターが静止画になる

- [ ] **Step 6: コミット**

```bash
git add src/lib/work-selection.ts src/components/WorksList.astro src/components/Stage.astro
git commit -m "作品に触れるとアバターが紹介する動きを追加

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 5: 開いたときの文鳥の演出

**Files:**
- Create: `src/components/Opening.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `[data-stage]`、`[data-avatar-idle]`、`[data-work-row]`、`public/avatar/buncho.webp`、`profile.copy`
- Produces: `html.is-opening`（演出の間だけ付く。付いていなければ赤い画面は表示されない）

- [ ] **Step 1: 演出の部品を書く**

ファイル: `src/components/Opening.astro`

```astro
---
interface Props {
  copy: string;
}

const { copy } = Astro.props;
---

<div class="opening" data-opening aria-hidden="true">
  <img data-opening-bird src="/avatar/buncho.webp" alt="" width="599" height="640" />
  <p data-opening-copy>{copy}</p>
</div>

<script>
  const root = document.documentElement;
  const opening = document.querySelector<HTMLElement>("[data-opening]");
  const bird = document.querySelector<HTMLImageElement>("[data-opening-bird]");
  const copy = document.querySelector<HTMLElement>("[data-opening-copy]");
  const stage = document.querySelector<HTMLElement>("[data-stage]");
  const avatar = document.querySelector<HTMLElement>("[data-avatar-idle]");

  // アバターの画像の中で、抱えられた文鳥がいる位置と大きさ（画像の幅・高さに対する割合）
  const HELD = { x: 0.42, y: 0.33, height: 0.24 };

  if (root.classList.contains("is-opening") && opening && bird && copy && stage && avatar) {
    let state: "bouncing" | "landing" | "done" = "bouncing";

    const finish = () => {
      state = "done";
      root.classList.remove("is-opening");
      window.removeEventListener("keydown", skip);
    };

    const land = async () => {
      if (state !== "bouncing") return;
      state = "landing";
      bird.getAnimations().forEach((animation) => animation.cancel());

      const from = bird.getBoundingClientRect();
      const body = avatar.getBoundingClientRect();
      const frame = stage.getBoundingClientRect();
      const dx = body.left + body.width * HELD.x - (from.left + from.width / 2);
      const dy = body.top + body.height * HELD.y - (from.top + from.height / 2);
      const scale = (body.height * HELD.height) / from.height;
      const timing: KeyframeAnimationOptions = { duration: 560, fill: "forwards" };

      bird.style.transformOrigin = "50% 50%";
      bird.animate(
        [
          { transform: "none", easing: "cubic-bezier(.2,.7,.4,1)" },
          {
            transform: `translate(${dx * 0.5}px, ${Math.min(dy, 0) - 90}px) scale(${(1 + scale) / 2})`,
            easing: "cubic-bezier(.6,0,.8,.4)",
          },
          { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
        ],
        timing,
      );
      copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
      document.querySelectorAll("[data-work-row]").forEach((row, index) => {
        row.animate(
          [
            { transform: "translateX(-60px)", opacity: 0 },
            { transform: "none", opacity: 1 },
          ],
          {
            duration: 420,
            delay: 180 + index * 45,
            easing: "cubic-bezier(.2,.8,.2,1)",
            fill: "backwards",
          },
        );
      });

      const inset = [
        frame.top,
        window.innerWidth - frame.right,
        window.innerHeight - frame.bottom,
        frame.left,
      ].map((value) => `${Math.max(0, value)}px`);
      await opening.animate(
        [{ clipPath: "inset(0)" }, { clipPath: `inset(${inset.join(" ")})` }],
        { ...timing, easing: "cubic-bezier(.7,0,.15,1)" },
      ).finished;
      await opening.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" })
        .finished;
      finish();
    };

    // 1回目で飛ばし、着地の途中でもう一度押すとすぐに終える
    const skip = () => {
      if (state === "bouncing") void land();
      else if (state === "landing") finish();
    };

    const bounce = async () => {
      await bird.decode().catch(() => {});
      if (state !== "bouncing") return;
      const rise = "cubic-bezier(.2,.7,.4,1)";
      const fall = "cubic-bezier(.6,0,.8,.4)";
      const hop = (offset: number, height: number): Keyframe[] => [
        { offset, transform: "scale(1.16,.82)", easing: rise },
        { offset: offset + 0.15, transform: `translateY(-${height}%) scale(.94,1.07)`, easing: fall },
      ];
      try {
        await bird.animate(
          [
            { offset: 0, transform: "translateY(-160%) scale(.94,1.07)", easing: fall },
            ...hop(0.2, 42),
            ...hop(0.5, 24),
            { offset: 0.8, transform: "scale(1.1,.9)", easing: rise },
            { offset: 0.9, transform: "scale(.97,1.03)" },
            { offset: 1, transform: "none" },
          ],
          { duration: 1300, fill: "both" },
        ).finished;
        await land();
      } catch {
        // 途中で飛ばされたとき。着地は skip から始まっている
      }
    };

    opening.addEventListener("click", skip);
    window.addEventListener("keydown", skip);
    void bounce();
  }
</script>

<style>
  .opening {
    position: fixed;
    inset: 0;
    z-index: 40;
    display: none;
    overflow: hidden;
    background: var(--red);
    cursor: pointer;
  }
  :global(html.is-opening) .opening {
    display: block;
  }
  img {
    position: absolute;
    top: 46%;
    left: 50%;
    width: min(42vw, 280px);
    height: auto;
    max-width: none;
    translate: -50% -50%;
    transform-origin: 50% 100%;
  }
  p {
    position: absolute;
    top: calc(46% + min(24vw, 160px) + 28px);
    right: 0;
    left: 0;
    color: #fff;
    font-size: clamp(22px, 3vw, 38px);
    font-weight: 800;
    text-align: center;
  }
</style>
```

- [ ] **Step 2: ページに組み込む**

`src/pages/index.astro` のimportに加える。

```ts
import Opening from "../components/Opening.astro";
```

`<body>` の直後に置く。

```astro
    <Opening copy={profile.copy} />
```

`<head>` の `is:inline` のスクリプトを差し替える。演出の処理が動かなかったときも、5秒で赤い画面を消す。

```astro
    <script is:inline>
      document.documentElement.classList.add("js");
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        document.documentElement.classList.add("is-opening");
        setTimeout(() => document.documentElement.classList.remove("is-opening"), 5000);
      }
    </script>
```

- [ ] **Step 3: ビルドとテストを通す**

Run: `npm test && npm run build && npm run test:build`
Expected: 型エラー0件、すべてPASS

- [ ] **Step 4: 動きを確かめる**

- 再読み込みのたびに演出が流れ、約2秒で終わる
- 文鳥がアバターの腕の位置に、ずれずに収まる（ずれる場合は `HELD` の値を直す）
- はずむ途中のクリックとキー操作で飛ばせる
- 1440×900、1024×768、390×844のどれでも、赤い面がステージの大きさに縮む
- 動きを減らす設定と、JavaScriptを切った状態で、赤い画面が出ない

- [ ] **Step 5: コミット**

```bash
git add src/components/Opening.astro src/pages/index.astro
git commit -m "開いたときに文鳥がはずむ演出を追加

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 6: 仕上げの確認

**Files:**
- Modify: `tailwind.config.mjs` など、確認で見つかった箇所だけ

**Interfaces:**
- Consumes: Task 1〜5 のすべて

- [ ] **Step 1: noteを取得できない状態でビルドする**

`src/data/links.ts` の `noteFeedUrl` を一時的に `"https://note.invalid/rss"` にする。

Run: `npm run build && grep -c 'note-heading' dist/index.html`
Expected: 警告が出てもビルドは通り、件数は `0`。確認後、`noteFeedUrl` を元に戻して `git diff --exit-code src/data/links.ts` が何も出さないことを確かめる

- [ ] **Step 2: ビルドした結果を通しで確認する**

Run: `npm run build && npm run test:build && npm run preview`

- 1440×900、1024×768、390×844で崩れず、`document.documentElement.scrollWidth <= innerWidth`
- 公開する7件だけが並び、Voyagerとうみとゆとりとが出ない
- 7件の作品、SNS 6件、OFUSE、noteのリンク先が正しい
- キーボードだけで、作品、「＋」、LIKESを操作でき、選択中の場所が見える
- コンソールにエラーがない
- 旧ポートフォリオが `/old_portfolio/index.html` で開く

- [ ] **Step 3: 見つかった問題を直してコミットする**

直した箇所があるときだけ、そのファイルを指定してコミットする。

```bash
git commit -m "リニューアルの仕上げの調整

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

- [ ] **Step 4: ユーザーに実物を見てもらう**

開発サーバーの画面で、次を判断してもらう。

- 演出のはずみ方と秒数
- 作品の色と一言説明
- 「うみとゆとりと」の、本家と小さなリンクの見せ方

## 公開前にユーザーが用意するもの

**お問い合わせのGoogleフォーム**：URLを `src/data/links.ts` の `contactHref` に入れる。文面の下書き：

> **TORICAへのお問い合わせ**
> ご感想、ご相談、不具合のご連絡など、お気軽にどうぞ。
>
> 1. お名前（ニックネーム可）※必須・短文
> 2. 返信先（メールアドレス、またはXのアカウントなど。返信が不要なら空欄で大丈夫です）・短文
> 3. 内容 ※必須・長文

**掲載許可**：出たものから `src/data/works.ts` の `published` を `true` にする。Voyager、うみとゆとりと（本家）、ファンムービーのリンクは、それぞれ別に切り替えられる。サムネイル画像の使用も許可に含めてもらい、画像は `public/works/` に保存して `imageSrc` を書き換える。
