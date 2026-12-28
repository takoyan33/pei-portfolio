import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { app, type Bindings } from "../src/index";
import { internalApp } from "../src/internal";

let db: DatabaseSync;
let env: Bindings;
beforeEach(() => {
  db = new DatabaseSync(":memory:");
  db.exec(
    readFileSync(
      new URL("../migrations/0002_portfolios.sql", import.meta.url),
      "utf8",
    ),
  );
  const insert = db.prepare(
    "INSERT INTO portfolios(id,title,date,format,body,published) VALUES(?,?,?,?,?,?)",
  );
  insert.run("older", "古い作品", "2026-01-01", "text", "自由な本文", 1);
  insert.run("newer", "新しい作品", "2026-11-28", "markdown", "## 自由な章", 1);
  insert.run("draft", "非公開", "2026-11-29", "text", "秘密", 0);
  // Exercise the actual Drizzle queries against SQLite with D1's raw result shape.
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
    TURNSTILE_SECRET_KEY: "",
  };
});
afterEach(() => db.close());
describe("portfolio read API", () => {
  it("excludes drafts and body; sorts results", async () => {
    const response = await app.request("/api/portfolios", {}, env);
    expect(response.status).toBe(200);
    const result = (await response.json()) as {
      total: number;
      items: { id: string }[];
    };
    expect(result.total).toBe(2);
    expect(result.items.map((x: { id: string }) => x.id)).toEqual([
      "newer",
      "older",
    ]);
    expect(result.items[0]).not.toHaveProperty("body");
    const old = (await (
      await app.request("/api/portfolios?order=old", {}, env)
    ).json()) as { items: { id: string }[] };
    expect(old.items[0].id).toBe("older");
  });
  it.each(["order=bad", "order=new&order=old"])("rejects %s", async (query) => {
    expect(
      (await app.request(`/api/portfolios?${query}`, {}, env)).status,
    ).toBe(400);
  });
  it("returns format and body, but hides unpublished details", async () => {
    const item = (await (
      await app.request("/api/portfolios/newer", {}, env)
    ).json()) as { content: { format: string; body: string } };
    expect(item.content).toEqual({ format: "markdown", body: "## 自由な章" });
    for (const id of ["draft", "missing"]) {
      expect((await app.request(`/api/portfolios/${id}`, {}, env)).status).toBe(
        404,
      );
    }
  });
  it("returns empty and unavailable distinctly", async () => {
    db.exec("DELETE FROM portfolios");
    expect(
      await (await app.request("/api/portfolios", {}, env)).json(),
    ).toEqual({ items: [], total: 0 });
    db.exec("DROP TABLE portfolios");
    expect((await app.request("/api/portfolios", {}, env)).status).toBe(503);
  });
  it("sets read CORS and does not expose writes", async () => {
    const response = await app.request(
      "/api/portfolios",
      { headers: { Origin: env.FE_ORIGIN } },
      env,
    );
    expect(response.headers.get("access-control-allow-origin")).toBe(
      env.FE_ORIGIN,
    );
    expect(response.headers.get("cache-control")).toBe(
      "public, max-age=60, stale-while-revalidate=300",
    );
    expect(
      (await app.request("/api/portfolios", { method: "POST" }, env)).status,
    ).toBe(404);
  });
});
