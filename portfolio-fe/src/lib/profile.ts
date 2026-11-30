import * as v from "valibot";
export const profile = {
  name: "Pei",
  introduction:
    "Peiの制作記録です。動くものをつくることに加えて、技術を選んだ理由や、実装で工夫した点を言葉にして残しています。",
  description:
    "このサイトでは、フロントエンドからAPI・データ保存まで、ひとつの制作物を通して紹介します。",
};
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
