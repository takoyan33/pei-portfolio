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
