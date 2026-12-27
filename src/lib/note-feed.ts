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
