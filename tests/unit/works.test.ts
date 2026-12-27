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
