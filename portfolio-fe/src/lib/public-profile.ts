import * as v from "valibot";
import { getJson } from "./content-api";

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
  const response = v.parse(
    profilesSchema,
    await getJson("/api/v1/profiles", signal),
  );
  return response.items[0] ?? null;
}
