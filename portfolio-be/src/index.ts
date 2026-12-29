// 公開Gateway Worker。DB Bindingは持たず、検証済みリクエストだけを
// Service Binding（INTERNAL）経由で内部Workerへ転送する。
// 公開側が侵害されてもDBへ直接触れる経路を残さないための分離。
import { sValidator } from "@hono/standard-validator";
import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { contactSchema } from "./schema";

export type Bindings = {
  INTERNAL: Fetcher;
  CONTACT_ENABLED?: string;
  ADMIN_API_ENABLED?: string;
  FE_ORIGIN: string;
  TURNSTILE_SECRET_KEY: string;
};
export const app = new Hono<{ Bindings: Bindings }>();
app.use("*", secureHeaders());
app.use("*", async (c, next) => {
  const requestId = crypto.randomUUID();
  const started = Date.now();
  c.header("X-Request-Id", requestId);
  c.header("Cache-Control", "no-store");
  await next();
  // Never include URLs, query strings, headers, payloads or raw errors.
  console.info(
    JSON.stringify({
      requestId,
      stage: "gateway",
      status: c.res.status,
      durationMs: Date.now() - started,
    }),
  );
});
app.use("/api/*", (c, next) =>
  cors({
    origin: c.env.FE_ORIGIN,
    allowMethods: ["GET", "POST", "PATCH", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    exposeHeaders: ["X-Request-Id"],
    maxAge: 600,
  })(c, next),
);
app.get("/api/health", (c) => c.json({ status: "ok" }));
app.use(
  "/api/contact",
  bodyLimit({
    maxSize: 24_000,
    onError: (c) => c.json({ error: "入力が長すぎます。" }, 413),
  }),
);
// CORSだけに頼らず、送信元OriginとContent-Typeをサーバー側でも確認する。
app.use("/api/contact", async (c, next) => {
  if (c.req.method !== "POST") return next();
  if (c.req.header("origin") !== c.env.FE_ORIGIN)
    return c.json({ error: "許可されていない送信元です。" }, 403);
  if (!c.req.header("content-type")?.startsWith("application/json"))
    return c.json({ error: "JSONを送信してください。" }, 415);
  try {
    await c.req.json();
  } catch {
    return c.json({ error: "JSONの形式が不正です。" }, 400);
  }
  return next();
});
// Turnstile検証（成功・hostname・action）を通った問い合わせだけを内部へ渡す。
// トークン自体は転送せず、保存対象の本文だけを送る。
app.post(
  "/api/contact",
  sValidator("json", contactSchema, (result, c) => {
    if (!result.success)
      return c.json({ error: "入力内容を確認してください。" }, 400);
  }),
  async (c) => {
    const { turnstileToken, ...contact } = c.req.valid("json");
    if (
      c.env.CONTACT_ENABLED === "false" ||
      !c.env.TURNSTILE_SECRET_KEY ||
      !c.env.INTERNAL
    )
      return c.json({ error: "現在お問い合わせを受け付けられません。" }, 503);
    try {
      const response = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            secret: c.env.TURNSTILE_SECRET_KEY,
            response: turnstileToken,
            remoteip: c.req.header("CF-Connecting-IP"),
          }),
          signal: AbortSignal.timeout(8000),
        },
      );
      if (!response.ok)
        return c.json(
          {
            error:
              "認証サービスに接続できません。時間をおいて再試行してください。",
          },
          503,
        );
      const verification = (await response.json()) as {
        success: boolean;
        hostname?: string;
        action?: string;
      };
      const hostname = new URL(c.env.FE_ORIGIN).hostname;
      // Cloudflare's official test key returns a dummy hostname/action; only permit it on local origins.
      const localTest =
        ["localhost", "127.0.0.1"].includes(hostname) &&
        c.env.TURNSTILE_SECRET_KEY === "1x0000000000000000000000000000000AA";
      if (
        !verification.success ||
        (!localTest &&
          (verification.hostname !== hostname ||
            verification.action !== "contact"))
      ) {
        return c.json(
          {
            error:
              "確認の有効期限が切れたか、認証に失敗しました。もう一度確認してください。",
          },
          400,
        );
      }
      return await c.env.INTERNAL.fetch("https://internal/internal/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contact),
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      // Never log names, email addresses, messages, or challenge tokens.
      return c.json(
        {
          error:
            "送信できませんでした。時間をおいて再試行するか、GitHubからご連絡ください。",
        },
        503,
      );
    }
  },
);
// 公開GETの成功応答だけ短時間キャッシュを許可する。公開データは
// migration・管理操作でしか変わらないため、ブラウザ再訪時のD1実行を
// 減らす代わりに、更新の反映が最大で max-age（60秒）＋
// stale-while-revalidate の裏側再検証まで遅れることを許容する。
// エラー応答・問い合わせPOST・管理系・healthは従来どおり no-store。
// 内部Worker側は一律 no-store のままで、公開境界であるここでだけ緩める。
export const PUBLIC_CACHE_CONTROL =
  "public, max-age=60, stale-while-revalidate=300";

async function forwardPublicGet(c: Context<{ Bindings: Bindings }>) {
  try {
    const url = new URL(c.req.url);
    const response = await c.env.INTERNAL.fetch(
      `https://internal${url.pathname}${url.search}`,
      { signal: AbortSignal.timeout(5000) },
    );
    // c.header で上書きしないと、全体ミドルウェアと内部Workerの
    // no-store が転送応答へ上書き適用されてしまう。
    c.header(
      "Cache-Control",
      response.status === 200 ? PUBLIC_CACHE_CONTROL : "no-store",
    );
    return response;
  } catch {
    return c.json(
      { error: { code: "UNAVAILABLE", message: "情報を取得できません。" } },
      503,
    );
  }
}

// 公開GETは許可したパスだけを明示的に転送する（任意パスのプロキシにしない）。
for (const path of [
  "/api/portfolios",
  "/api/portfolios/:id",
  "/api/histories",
  "/api/job",
  "/api/licenses",
]) {
  app.get(path, forwardPublicGet);
}
for (const resource of [
  "portfolios",
  "skills",
  "histories",
  "jobs",
  "licenses",
  "profiles",
  "front_skills",
  "back_skills",
  "infra_skills",
  "other_skills",
]) {
  for (const path of [`/api/v1/${resource}`, `/api/v1/${resource}/:id`]) {
    app.get(path, forwardPublicGet);
  }
}

// 管理APIはADMIN_API_ENABLEDが"true"のときだけ内部へ転送する。
// 本番設定でも"true"とし、緊急時は"false"へ戻して再デプロイすれば止められる。
// 転送ヘッダーは必要最小限に絞り、ログイン時のみ試行制限用のIPを渡す。
async function forwardAdminRequest(c: Context<{ Bindings: Bindings }>) {
  if (c.env.ADMIN_API_ENABLED !== "true")
    return c.json(
      { error: { code: "UNAVAILABLE", message: "管理APIは準備中です。" } },
      503,
    );
  const origin = c.req.header("origin");
  if (origin && origin !== c.env.FE_ORIGIN)
    return c.json(
      { error: { code: "FORBIDDEN", message: "許可されていない送信元です。" } },
      403,
    );
  const method = c.req.method;
  const hasBody = method === "POST" || method === "PATCH";
  if (
    hasBody &&
    c.req.path === "/api/v1/auth/login" &&
    !c.req.header("content-type")?.startsWith("application/json")
  )
    return c.json(
      {
        error: {
          code: "UNSUPPORTED_MEDIA_TYPE",
          message: "JSONを送信してください。",
        },
      },
      415,
    );
  try {
    const url = new URL(c.req.url);
    const headers = new Headers();
    if (c.req.header("authorization"))
      headers.set("Authorization", c.req.header("authorization") ?? "");
    if (hasBody && c.req.header("content-type"))
      headers.set("Content-Type", c.req.header("content-type") ?? "");
    if (url.pathname === "/api/v1/auth/login")
      headers.set("X-Client-IP", c.req.header("CF-Connecting-IP") ?? "unknown");
    return await c.env.INTERNAL.fetch(
      `https://internal${url.pathname}${url.search}`,
      {
        method,
        headers,
        body: hasBody ? await c.req.text() : undefined,
        signal: AbortSignal.timeout(10_000),
      },
    );
  } catch {
    return c.json(
      { error: { code: "UNAVAILABLE", message: "情報を処理できません。" } },
      503,
    );
  }
}

app.use(
  "/api/v1/auth/login",
  bodyLimit({
    maxSize: 2_000,
    onError: (c) =>
      c.json(
        { error: { code: "TOO_LARGE", message: "入力が長すぎます。" } },
        413,
      ),
  }),
);
app.use(
  "/api/v1/admin/*",
  bodyLimit({
    maxSize: 512_000,
    onError: (c) =>
      c.json(
        { error: { code: "TOO_LARGE", message: "入力が長すぎます。" } },
        413,
      ),
  }),
);
app.post("/api/v1/auth/login", forwardAdminRequest);
app.post("/api/v1/auth/logout", forwardAdminRequest);
app.get("/api/v1/auth/validate", forwardAdminRequest);
for (const resource of [
  "portfolios",
  "histories",
  "jobs",
  "licenses",
  "profiles",
  "front_skills",
  "back_skills",
  "infra_skills",
  "other_skills",
]) {
  app.get(`/api/v1/admin/${resource}`, forwardAdminRequest);
  app.get(`/api/v1/admin/${resource}/:id`, forwardAdminRequest);
  app.post(`/api/v1/admin/${resource}`, forwardAdminRequest);
  app.patch(`/api/v1/admin/${resource}/:id`, forwardAdminRequest);
}
app.notFound((c) => c.json({ error: "Not found" }, 404));
app.onError((_error, c) => c.json({ error: "処理に失敗しました。" }, 500));
export const worker = {
  fetch: (request: Request, env: Bindings, ctx: ExecutionContext) =>
    app.fetch(request, env, ctx),
  // 定期実行でもDBには直接触れず、期限切れデータの削除を内部Workerへ依頼する。
  // ログには個人情報を含めず、処理結果と件数だけを出す。
  async scheduled(_controller: ScheduledController, env: Bindings) {
    try {
      const response = await env.INTERNAL.fetch(
        "https://internal/internal/contacts/expire",
        { method: "POST" },
      );
      if (!response.ok) throw new Error("Internal cleanup failed");
      const result = (await response.json()) as { deleted: number };
      console.info(
        JSON.stringify({
          stage: "contact-retention",
          status: "ok",
          deleted: result.deleted,
        }),
      );
    } catch {
      console.error(
        JSON.stringify({ stage: "contact-retention", status: "failed" }),
      );
      throw new Error("Contact retention cleanup failed");
    }
    if (env.ADMIN_API_ENABLED !== "true") return;
    try {
      const response = await env.INTERNAL.fetch(
        "https://internal/internal/admin-auth/expire",
        { method: "POST" },
      );
      if (!response.ok) throw new Error("Admin auth cleanup failed");
      const result = (await response.json()) as {
        sessions: number;
        attempts: number;
      };
      console.info(
        JSON.stringify({
          stage: "admin-auth-retention",
          status: "ok",
          sessions: result.sessions,
          attempts: result.attempts,
        }),
      );
    } catch {
      console.error(
        JSON.stringify({ stage: "admin-auth-retention", status: "failed" }),
      );
      throw new Error("Admin auth cleanup failed");
    }
  },
};
export default worker;
