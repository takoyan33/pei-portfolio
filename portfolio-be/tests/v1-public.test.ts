import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { app, type Bindings } from "../src/index";
import { internalApp } from "../src/internal";

let db: DatabaseSync;
let env: Bindings;

beforeEach(() => {
  db = new DatabaseSync(":memory:");
  for (const file of [
    "../migrations/0002_portfolios.sql",
    "../migrations/0003_profile.sql",
    "../migrations/0007_content_read.sql",
    "../migrations/0028_add_skill_experience_labels.sql",
    "../samples/v1-public.sql",
  ]) {
    db.exec(readFileSync(new URL(file, import.meta.url), "utf8"));
  }
  db.exec(`
    INSERT INTO portfolios(id,title,date,format,body,published)
      VALUES('draft-portfolio','非公開','2026-02-01','text','秘密',0);
    INSERT INTO profile_entries(id,kind,start_date,title,published)
      VALUES('draft-history','history','2026-02','非公開',0);
    INSERT INTO profiles(id,content,published)
      VALUES('draft-profile','秘密',0);
    INSERT INTO skills(id,category,name,rating,published)
      VALUES('draft-skill','front','非公開',1,0);
  `);
  const client = {
    prepare: (sql: string) => ({
      bind: (...params: (string | number | null)[]) => ({
        raw: async () => {
          const statement = db.prepare(sql);
          statement.setReturnArrays(true);
          return statement.all(...params);
        },
      }),
    }),
  };
  env = {
    INTERNAL: {
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        internalApp.fetch(new Request(input, init), {
          DB: client as unknown as D1Database,
        }),
    } as Fetcher,
    FE_ORIGIN: "https://portfolio.example",
    ADMIN_API_ENABLED: "true",
    TURNSTILE_SECRET_KEY: "",
  };
});
afterEach(() => db.close());

describe("公開API v1", () => {
  it("全分類の公開スキルをまとめて取得し非公開を除外する", async () => {
    const response = await app.request("/api/v1/skills", {}, env);
    expect(response.status).toBe(200);
    const data = (await response.json()) as {
      items: { id: string; category: string }[];
      total: number;
    };
    expect(data.total).toBe(data.items.length);
    expect(data.items.map((item) => item.category)).toEqual(
      expect.arrayContaining(["front", "back", "infra", "other"]),
    );
    expect(data.items.some((item) => item.id === "draft-skill")).toBe(false);
  });
  const resources = [
    ["portfolios", "sample-v1-portfolio", "draft-portfolio"],
    ["histories", "sample-v1-history", "draft-history"],
    ["jobs", "sample-v1-career", "draft-history"],
    ["licenses", "sample-v1-license", "draft-history"],
    ["profiles", "sample-v1-profile", "draft-profile"],
    ["front_skills", "sample-v1-front", "draft-skill"],
    ["back_skills", "sample-v1-back", "draft-skill"],
    ["infra_skills", "sample-v1-infra", "draft-skill"],
    ["other_skills", "sample-v1-other", "draft-skill"],
  ] as const;

  it.each(resources)(
    "%sの一覧と詳細をD1から取得し、非公開データを隠す",
    async (resource, id, draft) => {
      const list = await app.request(`/api/v1/${resource}`, {}, env);
      expect(list.status).toBe(200);
      const data = (await list.json()) as {
        items: { id: string; published: boolean }[];
        total: number;
      };
      expect(data.items.map((item) => item.id)).toContain(id);
      expect(data.items.map((item) => item.id)).not.toContain(draft);
      expect(data.total).toBe(data.items.length);
      expect(data.items.every((item) => item.published)).toBe(true);
      expect(
        (await app.request(`/api/v1/${resource}/${id}`, {}, env)).status,
      ).toBe(200);
      expect(
        (await app.request(`/api/v1/${resource}/${draft}`, {}, env)).status,
      ).toBe(404);
      expect(
        (await app.request(`/api/v1/${resource}/missing`, {}, env)).status,
      ).toBe(404);
    },
  );

  it("制作実績の本文と並び順を返し、一覧には本文を含めない", async () => {
    const detail = (await (
      await app.request("/api/v1/portfolios/sample-v1-portfolio", {}, env)
    ).json()) as { content: { format: string; body: string } };
    expect(detail.content.format).toBe("markdown");
    expect(detail.content.body).toContain("架空の制作実績");
    expect(detail.content.body).toContain("\n\n");
    const list = (await (
      await app.request("/api/v1/portfolios?order=old", {}, env)
    ).json()) as { items: object[] };
    expect(list.items[0]).not.toHaveProperty("content");
    expect(
      (await app.request("/api/v1/portfolios?order=wrong", {}, env)).status,
    ).toBe(400);
  });

  it("資格・プロフィール・スキルを設計書の形で返す", async () => {
    expect(
      await (
        await app.request("/api/v1/licenses/sample-v1-license", {}, env)
      ).json(),
    ).toMatchObject({ name: "サンプル：資格", acquiredAt: "2025-03" });
    expect(
      await (
        await app.request("/api/v1/profiles/sample-v1-profile", {}, env)
      ).json(),
    ).toMatchObject({ hobbies: ["ボードゲーム"], favoriteFoods: ["ラーメン"] });
    expect(
      await (
        await app.request("/api/v1/front_skills/sample-v1-front", {}, env)
      ).json(),
    ).toMatchObject({ category: "front", rating: 2 });
    expect(
      (await app.request("/api/v1/back_skills/sample-v1-front", {}, env))
        .status,
    ).toBe(404);
  });

  it("公開書き込みを拒否し、管理ルートは認証を要求する", async () => {
    expect(
      (await app.request("/api/v1/profiles", { method: "POST" }, env)).status,
    ).toBe(404);
    expect((await app.request("/api/v1/admin/profiles", {}, env)).status).toBe(
      401,
    );
    expect(
      (
        await app.request(
          "/api/v1/admin/profiles/sample-v1-profile",
          { method: "PATCH" },
          env,
        )
      ).status,
    ).toBe(401);
    db.exec("DROP TABLE skills");
    expect((await app.request("/api/v1/front_skills", {}, env)).status).toBe(
      503,
    );
  });
});
