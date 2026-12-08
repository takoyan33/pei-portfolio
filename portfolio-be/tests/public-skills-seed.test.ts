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
});
