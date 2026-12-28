// 制作実績・Zenn記事のスキーマ（API応答と焼き込みデータの検証）と表示用ヘルパー。
// スキーマはビルド時プラグイン（scripts/work-content-plugin.ts）でも共用する。
import * as v from "valibot";
export const summarySchema = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  title: v.string(),
  date: v.pipe(
    v.string(),
    v.regex(/^\d{4}-\d{2}-\d{2}$/),
    v.check(
      (value) =>
        Number.isFinite(Date.parse(value)) &&
        new Date(value).toISOString().slice(0, 10) === value,
    ),
  ),
  summary: v.optional(v.string()),
  tags: v.array(v.string()),
  responsibilities: v.array(v.string()),
  thumbnail: v.optional(
    v.object({
      src: v.string(),
      alt: v.string(),
      width: v.number(),
      height: v.number(),
    }),
  ),
});
export const listSchema = v.object({
  items: v.array(summarySchema),
  total: v.number(),
});
export const detailSchema = v.object({
  ...summarySchema.entries,
  content: v.object({
    format: v.picklist(["markdown", "text"]),
    body: v.string(),
  }),
});
export const zennSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  title: v.string(),
  emoji: v.optional(v.string()),
  likes: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0))),
  url: v.pipe(
    v.string(),
    v.url(),
    v.check((value) => new URL(value).origin === "https://zenn.dev"),
  ),
  publishedAt: v.pipe(
    v.string(),
    v.check((value) => Number.isFinite(Date.parse(value))),
  ),
});
export const feedSchema = v.object({
  items: v.array(zennSchema),
  syncedAt: v.nullable(
    v.pipe(
      v.string(),
      v.check((value) => Number.isFinite(Date.parse(value))),
    ),
  ),
  username: v.nullable(v.string()),
});
export type Portfolio = v.InferOutput<typeof summarySchema>;
export type PortfolioDetail = v.InferOutput<typeof detailSchema>;
export type Feed = v.InferOutput<typeof feedSchema>;
// Markdown中のリンク・画像URL用。相対パスと、認証情報を含まないhttpsのみ許可する。
export function safeUrl(value: string) {
  if (/^\/(?![/\\])/.test(value) && !/[\\\s]/.test(value)) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : "";
  } catch {
    return "";
  }
}
// 本文先頭のH1はページ側の見出しと重複するため取り除く。
export function withoutLeadingTitle(value: string) {
  return value.replace(/^\s*#\s+[^\r\n]+(?:\r?\n){1,2}/, "");
}
// 制作実績本文の表示用正規化。ページ側にタイトル（h1）と要約を表示するため、
// 本文中のH1（先頭以外も含む。例: id=6の途中にあるタイトル見出し）と、
// 要約・冒頭の要約ブロックと重複する「## 概要」の見出し＋最初の段落を取り除く。
// 概要の後ろにある画像などは残す。コードブロック内の「#」は対象にしない。
// 根本的にはD1本文側で要約ブロックか概要のどちらかへ寄せるのが望ましい。
export function normalizeWorkBody(value: string) {
  const lines = withoutLeadingTitle(value).split(/\r?\n/);
  const kept: string[] = [];
  let inFence = false;
  let skippingOverviewLead = false;
  let overviewLeadStarted = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (!inFence && /^#\s+/.test(line)) continue;
    if (!inFence && /^##\s+概要\s*$/.test(line)) {
      skippingOverviewLead = true;
      overviewLeadStarted = false;
      continue;
    }
    if (skippingOverviewLead) {
      // 概要の最初の段落（空行まで）だけ落とし、画像・以降の内容は残す
      if (line.trim() === "") {
        if (overviewLeadStarted) skippingOverviewLead = false;
        if (kept.length && kept[kept.length - 1].trim() !== "") kept.push("");
        continue;
      }
      overviewLeadStarted = true;
      if (/^!\[/.test(line.trim()) || /^#{2,}\s/.test(line)) {
        skippingOverviewLead = false;
      } else {
        continue;
      }
    }
    kept.push(line);
  }
  return kept
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
// ?page= の値を検証し、1ページ9件前提で有効な範囲に丸める。
export function pageNumber(value: string | null, total: number) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0
    ? Math.min(n, Math.max(1, Math.ceil(total / 9)))
    : 1;
}
export function dateLabel(value: string) {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}
