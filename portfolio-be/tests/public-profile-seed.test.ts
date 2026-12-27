import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { app, type Bindings } from "../src/index";
import { internalApp } from "../src/internal";

describe("本番公開プロフィールの初期データ", () => {
  it("移行を再実行しても1件だけを公開GETで取得できる", async () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(
        readFileSync(
          new URL("../migrations/0007_content_read.sql", import.meta.url),
          "utf8",
        ),
      );
      const sql = readFileSync(
        new URL("../migrations/0009_public_profile.sql", import.meta.url),
        "utf8",
      );
      db.exec(sql);
      db.exec(sql);
      db.exec(
        readFileSync(
          new URL(
            "../migrations/0019_update_profile_hobbies.sql",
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
      const response = await app.request("/api/v1/profiles", {}, env);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        total: 1,
        items: [
          {
            id: "pei",
            content: expect.stringContaining("神奈川在住"),
            hobbies: ["音楽鑑賞", "観葉植物"],
            favoriteFoods: ["豚丼", "山岡家のラーメン🍜"],
            published: true,
          },
        ],
      });
    } finally {
      db.close();
    }
  });
});
