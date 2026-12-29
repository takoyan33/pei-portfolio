// 公開プロフィールの取得。画面遷移ごとの再取得を避けるため、
// sessionStorageに60秒だけキャッシュする（MSW時はシナリオ切り替えを邪魔しないよう使わない）。
import * as v from "valibot";
import { getJson, mockEnabled } from "./content-api";

const publicProfileSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
  content: v.string(),
  hobbies: v.array(v.string()),
  favoriteFoods: v.array(v.string()),
});
const profilesSchema = v.object({
  items: v.array(publicProfileSchema),
  total: v.pipe(v.number(), v.integer(), v.minValue(0)),
});

export type PublicProfile = v.InferOutput<typeof publicProfileSchema>;

export async function getPublicProfile(signal: AbortSignal) {
  const cacheKey = "pei-public-profile-v1";
  if (!mockEnabled && typeof window !== "undefined") {
    try {
      const cached = JSON.parse(sessionStorage.getItem(cacheKey) ?? "null");
      if (cached && Date.now() - cached.at < 60_000 && !signal.aborted) {
        return v.parse(profilesSchema, cached.data).items[0] ?? null;
      }
    } catch {
      // Storage may be unavailable or contain an old response.
    }
  }
  const response = v.parse(
    profilesSchema,
    await getJson("/api/v1/profiles", signal),
  );
  if (!mockEnabled && typeof window !== "undefined" && !signal.aborted) {
    try {
      sessionStorage.setItem(
        cacheKey,
        JSON.stringify({ at: Date.now(), data: response }),
      );
    } catch {
      // Continue without storage.
    }
  }
  return response.items[0] ?? null;
}
