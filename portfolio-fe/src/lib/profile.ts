import * as v from "valibot";
export const profile = {
  name: "Pei（阿部 舜平）",
  introduction:
    "神奈川県在住の社会人3年目のエンジニアです。大学在学中にプログラミングに興味を持ち、HTML・CSSから学習を始めました。",
  description:
    "文系大学を卒業後、フロントエンドエンジニアとしてWebサイトやWebシステムの構築に携わっています。現在はReactやVueを中心に、フロントエンド技術の向上を目指しています。",
  hobby: "ボードゲーム、ギター",
  license: "基本情報技術者試験",
  food: "豚丼と山岡家のラーメン🍜",
  philosophy:
    "UI/UX・設計からアーキテクチャ・実装まで、ものづくりのすべてをデザインし、ユーザーに届けます。",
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
