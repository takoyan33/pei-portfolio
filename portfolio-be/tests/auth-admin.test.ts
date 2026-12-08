import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { app, type Bindings } from "../src/index";
import { internalApp } from "../src/internal";
import { createPasswordHash, purgeAdminAuth } from "../src/services/admin-auth";

let sqlite: DatabaseSync;
let db: D1Database;
let env: Bindings;
let passwordHash: string;
const password: string = crypto.randomUUID();

beforeAll(async () => {
  passwordHash = await createPasswordHash(password);
});

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  for (const name of [
    "0002_portfolios.sql",
    "0003_profile.sql",
    "0007_content_read.sql",
    "0008_admin_auth.sql",
  ])
    sqlite.exec(
      readFileSync(new URL(`../migrations/${name}`, import.meta.url), "utf8"),
    );
  sqlite
    .prepare("INSERT INTO admin_users(id,email,password_hash) VALUES(?,?,?)")
    .run("admin-1", "admin@example.com", passwordHash);
  db = {
    prepare: (query: string) => ({
      bind: (...values: (string | number | null)[]) => ({
        all: async () => ({ results: sqlite.prepare(query).all(...values) }),
        run: async () => ({
          meta: { changes: sqlite.prepare(query).run(...values).changes },
        }),
      }),
    }),
  } as unknown as D1Database;
  env = {
    INTERNAL: {
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        internalApp.fetch(new Request(input, init), { DB: db }),
    } as Fetcher,
    FE_ORIGIN: "https://portfolio.example",
    ADMIN_API_ENABLED: "true",
    TURNSTILE_SECRET_KEY: "",
  };
});
afterEach(() => {
  vi.restoreAllMocks();
  sqlite.close();
});

async function login(email = "admin@example.com", secret = password) {
  return app.request(
    "/api/v1/auth/login",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://portfolio.example",
      },
      body: JSON.stringify({ email, password: secret }),
    },
    env,
  );
}

async function bearer() {
  const response = await login();
  expect(response.status).toBe(200);
  const body = (await response.json()) as { token: string };
  return `Bearer ${body.token}`;
}

function adminRequest(
  path: string,
  authorization: string,
  method = "GET",
  body?: unknown,
) {
  return app.request(
    `/api/v1/admin/${path}`,
    {
      method,
      headers: {
        Authorization: authorization,
        Origin: "https://portfolio.example",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    env,
  );
}

const examples = [
  [
    "portfolios",
    {
      id: "p1",
      title: "作品",
      date: "2026-12-08",
      tags: [],
      responsibilities: [],
      content: { format: "text", body: "本文" },
      published: false,
    },
    { title: "更新した作品" },
  ],
  [
    "histories",
    {
      id: "h1",
      startDate: "2026-01",
      title: "経歴",
      description: "説明",
      published: false,
    },
    { title: "更新した経歴" },
  ],
  [
    "jobs",
    {
      id: "j1",
      startDate: "2026-02",
      title: "職歴",
      description: "説明",
      published: false,
    },
    { title: "更新した職歴" },
  ],
  [
    "licenses",
    { id: "l1", name: "資格", acquiredAt: "2026-03", published: false },
    { name: "更新した資格" },
  ],
  [
    "profiles",
    {
      id: "pr1",
      content: "紹介",
      hobbies: [],
      favoriteFoods: [],
      published: false,
    },
    { content: "更新した紹介" },
  ],
  [
    "front_skills",
    {
      id: "f1",
      name: "HTML",
      rating: 2,
      description: "説明",
      icon: "front/html5.svg",
      sortOrder: 1,
      published: false,
    },
    { rating: 3 },
  ],
  [
    "back_skills",
    {
      id: "b1",
      name: "Hono",
      rating: 2,
      description: "説明",
      icon: "back/hono.svg",
      sortOrder: 1,
      published: false,
    },
    { rating: 3 },
  ],
  [
    "infra_skills",
    {
      id: "i1",
      name: "Cloudflare",
      rating: 2,
      description: "説明",
      icon: "infra/cloudflare.svg",
      sortOrder: 1,
      published: false,
    },
    { rating: 3 },
  ],
  [
    "other_skills",
    {
      id: "o1",
      name: "Figma",
      rating: 2,
      description: "説明",
      icon: "other/figma.svg",
      sortOrder: 1,
      published: false,
    },
    { rating: 3 },
  ],
] as const;

describe("管理者認証と管理API", () => {
  it("管理画面からのPATCHプリフライトに認証ヘッダーを許可する", async () => {
    const response = await app.request(
      "/api/v1/admin/profiles/pr1",
      {
        method: "OPTIONS",
        headers: {
          Origin: "https://portfolio.example",
          "Access-Control-Request-Method": "PATCH",
          "Access-Control-Request-Headers": "authorization,content-type",
        },
      },
      env,
    );
    expect(response.status).toBe(204);
    expect(response.headers.get("Access-Control-Allow-Methods")).toContain(
      "PATCH",
    );
    expect(response.headers.get("Access-Control-Allow-Headers")).toContain(
      "Authorization",
    );
  });

  it("本番で無効設定なら認証・管理ルートを公開しない", async () => {
    env.ADMIN_API_ENABLED = "false";
    expect((await login()).status).toBe(503);
    expect((await adminRequest("profiles", "")).status).toBe(503);
  });
  it("ローカル初期登録用SQLのハッシュでログインできる", async () => {
    const sql = execFileSync(
      process.execPath,
      ["scripts/create-admin-sql.mjs", "cli@example.com"],
      {
        cwd: new URL("../", import.meta.url),
        input: password,
        encoding: "utf8",
      },
    );
    sqlite.exec(sql);
    expect((await login("cli@example.com")).status).toBe(200);
  });

  it("ログインしてトークンを検証し、非公開Workerから下書きを取得できる", async () => {
    const response = await login();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const result = (await response.json()) as {
      token: string;
      expiresAt: string;
      user: { id: string; email: string };
    };
    expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(result.user).toEqual({ id: "admin-1", email: "admin@example.com" });
    expect(Date.parse(result.expiresAt)).toBeGreaterThan(Date.now());
    expect(
      sqlite.prepare("SELECT token_hash FROM admin_sessions").get(),
    ).not.toMatchObject({ token_hash: result.token });
    const authorization = `Bearer ${result.token}`;
    const validated = await app.request(
      "/api/v1/auth/validate",
      { headers: { Authorization: authorization } },
      env,
    );
    expect(validated.status).toBe(200);
    expect(await validated.json()).toEqual({ user: result.user });
    const direct = await internalApp.request(
      "/api/v1/admin/profiles",
      { headers: { Authorization: authorization } },
      { DB: db },
    );
    expect(direct.status).toBe(200);
  });

  it("9リソースで認証付きの作成・一覧・詳細・部分更新ができる", async () => {
    const authorization = await bearer();
    for (const [resource, input, patch] of examples) {
      const created = await adminRequest(
        resource,
        authorization,
        "POST",
        input,
      );
      expect(created.status, resource).toBe(201);
      expect(await created.json()).toMatchObject(input);
      const list = await adminRequest(resource, authorization);
      expect(list.status).toBe(200);
      expect(await list.json()).toMatchObject({ items: [input], total: 1 });
      const detail = await adminRequest(
        `${resource}/${input.id}`,
        authorization,
      );
      expect(detail.status).toBe(200);
      expect(await detail.json()).toMatchObject(input);
      const changed = await adminRequest(
        `${resource}/${input.id}`,
        authorization,
        "PATCH",
        patch,
      );
      expect(changed.status).toBe(200);
      expect(await changed.json()).toMatchObject({ ...input, ...patch });
    }
  });

  it("未認証・期限切れ・無効化済み管理者を拒否する", async () => {
    expect((await adminRequest("profiles", "")).status).toBe(401);
    expect((await app.request("/api/v1/auth/validate", {}, env)).status).toBe(
      401,
    );
    const authorization = await bearer();
    sqlite.prepare("UPDATE admin_sessions SET expires_at = 0").run();
    expect((await adminRequest("profiles", authorization)).status).toBe(401);
    sqlite.prepare("UPDATE admin_sessions SET expires_at = 9999999999").run();
    sqlite.prepare("UPDATE admin_users SET disabled = 1").run();
    expect((await adminRequest("profiles", authorization)).status).toBe(401);
  });

  it("誤った資格情報を拒否し、6回目以降を15分間制限する", async () => {
    for (let count = 0; count < 5; count++)
      expect(
        (await login("admin@example.com", "不正なパスワード")).status,
      ).toBe(401);
    expect((await login()).status).toBe(429);
  });

  it("不正JSON・送信元・入力値・ID競合を区別する", async () => {
    expect(
      (await app.request("/api/v1/auth/login", { method: "POST" }, env)).status,
    ).toBe(415);
    expect((await login("nobody@example.com")).status).toBe(401);
    const foreign = await app.request(
      "/api/v1/auth/login",
      {
        method: "POST",
        headers: {
          Origin: "https://other.example",
          "Content-Type": "application/json",
        },
        body: "{}",
      },
      env,
    );
    expect(foreign.status).toBe(403);
    const authorization = await bearer();
    expect(
      (await adminRequest("profiles", authorization, "POST", examples[4][1]))
        .status,
    ).toBe(201);
    expect(
      (await adminRequest("profiles", authorization, "POST", examples[4][1]))
        .status,
    ).toBe(409);
    expect(
      (
        await adminRequest("profiles/pr1", authorization, "PATCH", {
          id: "changed",
        })
      ).status,
    ).toBe(422);
    expect((await adminRequest("profiles/missing", authorization)).status).toBe(
      404,
    );
  });

  it("不正JSON・大きすぎる本文・DB障害を安全に返す", async () => {
    const authorization = await bearer();
    const invalid = await app.request(
      "/api/v1/admin/profiles",
      {
        method: "POST",
        headers: {
          Authorization: authorization,
          "Content-Type": "application/json",
        },
        body: "{",
      },
      env,
    );
    expect(invalid.status).toBe(400);
    const large = await adminRequest("profiles", authorization, "POST", {
      ...examples[4][1],
      content: "a".repeat(513_000),
    });
    expect(large.status).toBe(413);
    sqlite.exec("DROP TABLE admin_sessions");
    expect((await adminRequest("profiles", authorization)).status).toBe(503);
  });

  it("期限切れセッションと試行記録を整理する", async () => {
    const authorization = await bearer();
    sqlite.prepare("UPDATE admin_sessions SET expires_at = 0").run();
    sqlite
      .prepare("INSERT INTO admin_login_attempts VALUES('expired',1,0)")
      .run();
    expect(await purgeAdminAuth(db)).toMatchObject({
      sessions: 1,
      attempts: 1,
    });
    expect((await adminRequest("profiles", authorization)).status).toBe(401);
  });
});
