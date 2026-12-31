// スキルデータの取得と整形。カテゴリ（Frontend/Backend/Infra/Other）ごとに
// 対応するAPIエンドポイントがあり、表示順もこの定義順に従う。
import * as v from "valibot";
import { getJson } from "./content-api";

export const skillResources = [
  { path: "front_skills", label: "Frontend", category: "front" },
  { path: "back_skills", label: "Backend", category: "back" },
  { path: "infra_skills", label: "Infra", category: "infra" },
  { path: "other_skills", label: "Other", category: "other" },
] as const;

export type SkillResource = (typeof skillResources)[number];
const skillSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  category: v.picklist(["front", "back", "infra", "other"]),
  name: v.pipe(v.string(), v.minLength(1)),
  icon: v.pipe(v.string(), v.regex(/^[a-z0-9/_-]+\.svg$/)),
  rating: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(4)),
  description: v.string(),
  // migration未適用のAPI応答でも落ちないよう、欠けたらfalseとして扱う。
  workExperience: v.optional(v.boolean(), false),
  personalExperience: v.optional(v.boolean(), false),
  sortOrder: v.number(),
});
const skillsSchema = v.object({
  items: v.array(skillSchema),
  total: v.pipe(v.number(), v.integer(), v.minValue(0)),
});

export type PublicSkill = v.InferOutput<typeof skillSchema>;

export async function getAllSkills(signal: AbortSignal) {
  return v.parse(skillsSchema, await getJson("/api/v1/skills", signal)).items;
}

// カテゴリ別取得。応答に別カテゴリが混ざっていたらデータ不整合としてエラーにする。
export async function getSkills(resource: SkillResource, signal: AbortSignal) {
  const response = v.parse(
    skillsSchema,
    await getJson(`/api/v1/${resource.path}`, signal),
  );
  if (response.items.some((item) => item.category !== resource.category))
    throw new Error("スキルの分類が不正です。");
  return response.items;
}

/** description先頭の「経験年数：◯年」行を分離し、残りを説明文として返す。 */
export function splitSkillDescription(description: string): {
  experience: string | null;
  detail: string;
} {
  const match = description.match(/^経験年数[:：]\s*([^\n]+)\n?/);
  if (!match) return { experience: null, detail: description };
  return {
    experience: match[1].trim(),
    detail: description.slice(match[0].length),
  };
}
