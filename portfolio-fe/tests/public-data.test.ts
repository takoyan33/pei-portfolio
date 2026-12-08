import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { handlers } from "../src/mocks/handlers";

vi.mock("void/env", () => ({
  env: { VITE_API_BASE_URL: "https://api.example", VITE_ENABLE_MSW: "false" },
}));

import { getPublicProfile } from "../src/lib/public-profile";
import { getSkills, skillResources } from "../src/lib/skills";

const server = setupServer(...handlers);
const signal = () => new AbortController().signal;
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("D1公開プロフィールAPI", () => {
  it("プロフィール一覧から公開本文を取得する", async () => {
    const profile = await getPublicProfile(signal());
    expect(profile).toMatchObject({
      id: "sample-profile",
      hobbies: ["読書"],
      favoriteFoods: ["ラーメン"],
    });
  });

  it("空の一覧はプロフィールなしとして扱う", async () => {
    server.use(
      http.get("*/api/v1/profiles", () =>
        HttpResponse.json({ items: [], total: 0 }),
      ),
    );
    expect(await getPublicProfile(signal())).toBeNull();
  });

  it("壊れたレスポンスを画面に渡さない", async () => {
    server.use(
      http.get("*/api/v1/profiles", () =>
        HttpResponse.json({ items: [{ content: "不足" }], total: 1 }),
      ),
    );
    await expect(getPublicProfile(signal())).rejects.toThrow();
  });
});

describe("D1公開スキルAPI", () => {
  it.each(skillResources)("$labelの分類別一覧を取得する", async (resource) => {
    const items = await getSkills(resource, signal());
    expect(items).toHaveLength(1);
    expect(items[0].category).toBe(resource.category);
    expect(items[0].rating).toBe(2);
  });

  it("別分類や不正な評価を拒否する", async () => {
    server.use(
      http.get("*/api/v1/front_skills", () =>
        HttpResponse.json({
          items: [
            {
              id: "wrong",
              category: "back",
              name: "不正",
              icon: "front/html5.svg",
              rating: 5,
              description: "説明",
              sortOrder: 1,
            },
          ],
          total: 1,
        }),
      ),
    );
    await expect(getSkills(skillResources[0], signal())).rejects.toThrow();
  });

  it("API障害を失敗として返す", async () => {
    server.use(
      http.get(
        "*/api/v1/back_skills",
        () => new HttpResponse(null, { status: 503 }),
      ),
    );
    await expect(getSkills(skillResources[1], signal())).rejects.toThrow(
      "取得できません",
    );
  });
});
