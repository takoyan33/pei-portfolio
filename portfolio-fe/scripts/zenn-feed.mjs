import { XMLParser, XMLValidator } from "fast-xml-parser";
export function parseFeed(xml, username) {
  if (/<!DOCTYPE/i.test(xml)) throw new Error("DTDは受け付けません。");
  if (XMLValidator.validate(xml) !== true) throw new Error("RSSが不正です。");
  const parsed = new XMLParser({
    processEntities: true,
    parseTagValue: false,
  }).parse(xml);
  if (!parsed.rss?.channel) throw new Error("RSS channelがありません。");
  const raw = parsed.rss.channel.item;
  const entries = raw ? (Array.isArray(raw) ? raw : [raw]) : [];
  const items = [];
  const seen = new Set();
  for (const entry of entries) {
    const url = new URL(entry.link);
    if (url.origin !== "https://zenn.dev")
      throw new Error("Zenn以外の記事URLです。");
    if (!url.pathname.startsWith(`/${username}/articles/`)) continue;
    const date = new Date(entry.pubDate);
    if (!entry.title || !Number.isFinite(date.getTime()))
      throw new Error("記事タイトルまたは公開日が不正です。");
    url.search = "";
    url.hash = "";
    if (seen.has(url.href)) continue;
    seen.add(url.href);
    items.push({
      id: url.pathname,
      title: String(entry.title),
      url: url.href,
      publishedAt: date.toISOString(),
    });
  }
  items.sort(
    (a, b) =>
      b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id),
  );
  return items;
}
