import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { app, type Bindings } from "../src/index";
import { internalApp } from "../src/internal";

describe("公開スキルの移行データ", () => {
  it("再適用しても重複せず、4分類の評価と説明文を公開GETで返す", async () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(
        readFileSync(
          new URL("../migrations/0007_content_read.sql", import.meta.url),
          "utf8",
        ),
      );
      const sql = readFileSync(
        new URL("../migrations/0010_seed_skills.sql", import.meta.url),
        "utf8",
      );
      db.exec(sql);
      db.exec(sql);
      db.exec(
        readFileSync(
          new URL(
            "../migrations/0028_add_skill_experience_labels.sql",
            import.meta.url,
          ),
          "utf8",
        ),
      );
      const client = {
        prepare: (statement: string) => ({
          bind: (...params: (string | number | null)[]) => ({
            raw: async () => {
              const query = db.prepare(statement);
              query.setReturnArrays(true);
              return query.all(...params);
            },
          }),
        }),
      };
      const env: Bindings = {
        INTERNAL: {
          fetch: (input: RequestInfo | URL, init?: RequestInit) =>
            internalApp.fetch(new Request(input, init), {
              DB: client as unknown as D1Database,
            }),
        } as Fetcher,
        FE_ORIGIN: "https://portfolio.example",
        TURNSTILE_SECRET_KEY: "",
      };
      for (const [resource, expected] of [
        ["front_skills", 7],
        ["back_skills", 6],
        ["infra_skills", 4],
        ["other_skills", 7],
      ] as const) {
        const response = await app.request(`/api/v1/${resource}`, {}, env);
        expect(response.status).toBe(200);
        const data = (await response.json()) as {
          total: number;
          items: { id: string; description: string }[];
        };
        expect(data.total).toBe(expected);
        expect(data.items).toHaveLength(expected);
        expect(
          data.items.every((item) => item.description.includes("\n")),
        ).toBe(true);
      }
      const response = await app.request(
        "/api/v1/front_skills/front-1",
        {},
        env,
      );
      expect(await response.json()).toMatchObject({
        name: "HTML",
        rating: 4,
        icon: "front/html5.svg",
        description: expect.stringContaining("セマンティックなマークアップ"),
      });
      expect(db.prepare("SELECT COUNT(*) AS count FROM skills").get()).toEqual({
        count: 24,
      });
    } finally {
      db.close();
    }
  });

  it("0021でNeon現行値27件へ合わせ直し、再適用しても変わらない", async () => {
    const db = new DatabaseSync(":memory:");
    try {
      const apply = (name: string) =>
        db.exec(
          readFileSync(
            new URL(`../migrations/${name}`, import.meta.url),
            "utf8",
          ),
        );
      apply("0007_content_read.sql");
      apply("0010_seed_skills.sql");
      apply("0015_add_void_codex_skills.sql");
      apply("0016_update_cursor_claude_experience.sql");
      apply("0021_sync_skills_from_neon.sql");
      apply("0021_sync_skills_from_neon.sql");
      apply("0028_add_skill_experience_labels.sql");
      const rows = db
        .prepare(
          "SELECT id, category, name, rating, description, icon, work_experience, personal_experience, sort_order FROM skills ORDER BY category, sort_order",
        )
        .all() as {
        id: string;
        category: string;
        name: string;
        rating: number;
        description: string;
        icon: string;
        work_experience: number;
        personal_experience: number;
        sort_order: number;
      }[];
      expect(rows).toHaveLength(27);
      const byCategory = (category: string) =>
        rows.filter((row) => row.category === category);
      expect(byCategory("front")).toHaveLength(8);
      expect(byCategory("back")).toHaveLength(6);
      expect(byCategory("infra")).toHaveLength(4);
      expect(byCategory("other")).toHaveLength(9);
      expect(byCategory("other").map((row) => row.name)).toEqual([
        "Figma",
        "GitHub",
        "Claude Code",
        "Docker",
        "Atlassian",
        "Codex",
        "Cursor",
        "Adobe",
        "Bitbucket",
      ]);
      expect(byCategory("back").map((row) => row.name)).toEqual([
        "Firebase",
        "Ruby",
        "PHP",
        "Hono",
        "Prisma",
        "Neon",
      ]);
      const byName = (name: string) => rows.find((row) => row.name === name);
      expect(byName("GitHub")).toMatchObject({ rating: 4 });
      expect(byName("GitHub")?.description).toContain("経験年数：4年");
      expect(byName("Docker")).toMatchObject({ rating: 3 });
      expect(byName("Claude Code")).toMatchObject({ rating: 3 });
      expect(byName("Claude Code")?.description).toContain("経験年数：1年");
      expect(byName("Cursor")?.description).toContain("経験年数：半年");
      expect(byName("Cloudflare")?.description).toContain("経験年数：1年");
      expect(byName("Hono")?.description).toContain("経験年数：半年");
      expect(byName("Void")).toMatchObject({ icon: "front/voidzero.svg" });
      expect(byName("Void")?.description).toContain("経験年数：半年");
      expect(byName("Codex")).toMatchObject({ icon: "other/openai.svg" });
      expect(byName("Codex")?.description).toContain("経験年数：半年");
      expect(byName("Atlassian")).toMatchObject({
        id: "other-atlassian",
        rating: 2,
        icon: "other/atlassian.svg",
        sort_order: 5,
      });
      expect(
        rows.every((row) => row.description.startsWith("経験年数：")),
      ).toBe(true);
      // 実務＋個人開発12件、実務のみ3件、個人開発のみ12件。
      expect(
        rows.filter(
          (row) => row.work_experience === 1 && row.personal_experience === 1,
        ),
      ).toHaveLength(12);
      expect(
        rows.filter(
          (row) => row.work_experience === 1 && row.personal_experience === 0,
        ),
      ).toHaveLength(3);
      expect(
        rows.filter(
          (row) => row.work_experience === 0 && row.personal_experience === 1,
        ),
      ).toHaveLength(12);
      expect(byName("HTML")).toMatchObject({
        work_experience: 1,
        personal_experience: 1,
      });
      expect(byName("Claude Code")).toMatchObject({
        work_experience: 1,
        personal_experience: 0,
      });
      expect(byName("Hono")).toMatchObject({
        work_experience: 0,
        personal_experience: 1,
      });
    } finally {
      db.close();
    }
  });
});
