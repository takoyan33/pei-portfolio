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
      new URL("../migrations/0003_profile.sql", import.meta.url),
      "utf8",
    ),
  );
  const insert = db.prepare(
    "INSERT INTO profile_entries(id,kind,start_date,title,published) VALUES(?,?,?,?,?)",
  );
  insert.run("older", "history", "2025-01", "以前の活動", 1);
  insert.run("newer", "history", "2026-11", "最近の活動", 1);
  insert.run("draft", "history", "2026-12", "非公開", 0);
  insert.run("job", "career", "2026-01", "職歴", 1);
  insert.run("license", "license", "2026-02", "資格", 1);
  const client = {
    prepare: (sql: string) => ({
      bind: (...params: (string | number | null)[]) => ({
        raw: async () => {
          const s = db.prepare(sql);
          s.setReturnArrays(true);
          return s.all(...params);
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
describe("profile API", () => {
  it("filters drafts and kinds and sorts newest first", async () => {
    const result = (await (
      await app.request("/api/histories", {}, env)
    ).json()) as { items: { id: string }[] };
    expect(result.items.map((i) => i.id)).toEqual(["newer", "older"]);
    const jobs = (await (await app.request("/api/job", {}, env)).json()) as {
      items: { id: string }[];
    };
    expect(jobs.items.map((i) => i.id)).toEqual(["job"]);
  });
  it("returns the license contract without private fields", async () => {
    expect(await (await app.request("/api/licenses", {}, env)).json()).toEqual({
      items: [{ id: "license", acquiredAt: "2026-02", name: "資格" }],
    });
  });
  it("distinguishes empty data from database failure", async () => {
    db.exec("DELETE FROM profile_entries");
    expect(await (await app.request("/api/histories", {}, env)).json()).toEqual(
      { items: [] },
    );
    db.exec("DROP TABLE profile_entries");
    expect((await app.request("/api/histories", {}, env)).status).toBe(503);
  });
  it("rejects invalid registration data", () => {
    expect(() =>
      db.exec(
        "INSERT INTO profile_entries(id,kind,start_date,title) VALUES('bad','history','2026-13','Bad')",
      ),
    ).toThrow();
    expect(() =>
      db.exec(
        "INSERT INTO profile_entries(id,kind,start_date,end_date,title) VALUES('bad','history','2026-11','2020-01','Bad')",
      ),
    ).toThrow();
  });
  it("has no public write route and caches public reads briefly", async () => {
    expect(
      (await app.request("/api/job", { method: "POST" }, env)).status,
    ).toBe(404);
    const response = await app.request(
      "/api/job",
      { headers: { Origin: env.FE_ORIGIN } },
      env,
    );
    expect(response.headers.get("cache-control")).toBe(
      "public, max-age=60, stale-while-revalidate=300",
    );
    expect(response.headers.get("access-control-allow-origin")).toBe(
      env.FE_ORIGIN,
    );
  });
});
