// 経歴・職歴（タイムライン）と資格のスキーマ。日付は年月（YYYY-MM）単位で扱う。
import * as v from "valibot";

const month = v.pipe(v.string(), v.regex(/^[0-9]{4}-(0[1-9]|1[0-2])$/));
export const timelineSchema = v.pipe(
  v.object({
    id: v.pipe(v.string(), v.minLength(1)),
    startDate: month,
    endDate: v.optional(month),
    title: v.pipe(v.string(), v.minLength(1)),
    description: v.string(),
  }),
  v.check((item) => !item.endDate || item.endDate >= item.startDate),
);
export const licenseSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  acquiredAt: month,
  name: v.pipe(v.string(), v.minLength(1)),
});
// idの重複はデータ不整合として弾く（Reactのkey衝突も防ぐ）。
export const timelinesSchema = v.object({
  items: v.pipe(
    v.array(timelineSchema),
    v.check((items) => new Set(items.map((i) => i.id)).size === items.length),
  ),
});
export const licensesSchema = v.object({
  items: v.pipe(
    v.array(licenseSchema),
    v.check((items) => new Set(items.map((i) => i.id)).size === items.length),
  ),
});
export type TimelineItem = v.InferOutput<typeof timelineSchema>;
export type License = v.InferOutput<typeof licenseSchema>;
export function monthLabel(value: string) {
  return `${value.slice(0, 4)}年${Number(value.slice(5))}月`;
}
