import { describe, expect, it } from "vitest";
import { parseFeed } from "../scripts/zenn-feed.mjs";

const item = (path, date = "Sat, 28 Nov 2026 00:00:00 GMT") =>
  `<item><title>設計 &amp; 実装</title><link>https://zenn.dev/${path}</link><pubDate>${date}</pubDate></item>`;
const feed = (body) =>
  `<rss version="2.0"><channel><title>Test</title>${body}</channel></rss>`;
describe("Zenn RSS synchronization", () => {
  it("extracts only account articles, decodes titles, deduplicates, sorts", () => {
    const result = parseFeed(
      feed(
        item("pei/articles/new") +
          item("pei/books/book") +
          item("other/articles/no") +
          item("pei/articles/new") +
          item("pei/articles/old", "Sun, 01 Nov 2026 00:00:00 GMT"),
      ),
      "pei",
    );
    expect(result).toHaveLength(2);
    expect(result[0].title).toBe("設計 & 実装");
    expect(result[1].url).toBe("https://zenn.dev/pei/articles/old");
  });
  it("accepts an empty feed", () =>
    expect(parseFeed(feed(""), "pei")).toEqual([]));
  it("rejects malformed data instead of publishing it", () => {
    expect(() => parseFeed("not rss", "pei")).toThrow();
    expect(() =>
      parseFeed(feed(item("pei/articles/a", "bad date")), "pei"),
    ).toThrow();
    expect(() => parseFeed(`<!DOCTYPE rss>${feed("")}`, "pei")).toThrow();
  });
});
