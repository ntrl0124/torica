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
