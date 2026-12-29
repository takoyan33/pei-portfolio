// v1管理API（内部Worker側）。到達可否はGatewayのADMIN_API_ENABLEDで制御する。
// ここは認証・監査ログ記録と入出力の整形に専念する。
import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import * as v from "valibot";
import { recordAdminAudit } from "../services/admin-audit";
import {
  AuthError,
  loginAdmin,
  logoutAdmin,
  validateAdmin,
} from "../services/admin-auth";
import {
  ContentError,
  type ContentResource,
  createManagedContent,
  getManagedContent,
  listManagedContent,
  patchManagedContent,
} from "../services/content-admin";

const resources = new Set<ContentResource>([
  "portfolios",
  "histories",
  "jobs",
  "licenses",
  "profiles",
  "front_skills",
  "back_skills",
  "infra_skills",
  "other_skills",
]);
const loginSchema = v.strictObject({
  email: v.pipe(v.string(), v.email(), v.maxLength(254)),
  password: v.pipe(v.string(), v.minLength(1), v.maxLength(1024)),
});

export const adminV1Routes = new Hono<{ Bindings: { DB: D1Database } }>();

function error(code: string, message: string) {
  return { error: { code, message } };
}

// 認証失敗の理由は必要最小限だけ返し、詳細は外部へ漏らさない。
function authFailure(cause: unknown) {
  if (!(cause instanceof AuthError))
    return {
      status: 503 as const,
      body: error("UNAVAILABLE", "認証できません。"),
    };
  if (cause.code === "RATE_LIMIT")
    return {
      status: 429 as const,
      body: error(
        "RATE_LIMIT",
        "試行回数が多すぎます。15分後にお試しください。",
      ),
    };
  if (cause.code === "INVALID_CREDENTIALS")
    return {
      status: 401 as const,
      body: error("INVALID_CREDENTIALS", "認証情報を確認してください。"),
    };
  return {
    status: 503 as const,
    body: error("UNAVAILABLE", "認証できません。"),
  };
}

function contentFailure(cause: unknown) {
  if (cause instanceof ContentError) {
    if (cause.code === "INVALID_INPUT")
      return {
        status: 422 as const,
        body: error("INVALID_INPUT", "入力内容を確認してください。"),
      };
    if (cause.code === "NOT_FOUND")
      return {
        status: 404 as const,
        body: error("NOT_FOUND", "対象が見つかりません。"),
      };
    if (cause.code === "ID_CONFLICT")
      return {
        status: 409 as const,
        body: error("ID_CONFLICT", "同じIDが既に存在します。"),
      };
  }
  return {
    status: 503 as const,
    body: error("UNAVAILABLE", "情報を処理できません。"),
  };
}

function resourceOf(value: string): ContentResource | null {
  return resources.has(value as ContentResource)
    ? (value as ContentResource)
    : null;
}

adminV1Routes.use(
  "/auth/login",
  bodyLimit({
    maxSize: 2_000,
    onError: (c) => c.json(error("TOO_LARGE", "入力が長すぎます。"), 413),
  }),
);
adminV1Routes.post("/auth/login", async (c) => {
  if (!c.req.header("content-type")?.startsWith("application/json"))
    return c.json(
      error("UNSUPPORTED_MEDIA_TYPE", "JSONを送信してください。"),
      415,
    );
  const raw = await c.req.json().catch(() => null);
  if (raw === null)
    return c.json(error("INVALID_JSON", "JSONの形式が不正です。"), 400);
  const parsed = v.safeParse(loginSchema, raw);
  if (!parsed.success)
    return c.json(error("INVALID_INPUT", "入力内容を確認してください。"), 422);
  try {
    const result = await loginAdmin(
      c.env.DB,
      parsed.output.email,
      parsed.output.password,
      c.req.header("X-Client-IP") ?? "unknown",
    );
    await recordAdminAudit(c.env.DB, {
      eventType: "login_success",
      resource: "auth",
      status: 200,
    });
    return c.json(result);
  } catch (cause) {
    const failure = authFailure(cause);
    await recordAdminAudit(c.env.DB, {
      eventType: "login_failure",
      resource: "auth",
      status: failure.status,
    });
    return c.json(failure.body, failure.status);
  }
});

// ログアウトでセッションを即時失効させる。本文は受け取らない。
adminV1Routes.post("/auth/logout", async (c) => {
  try {
    const user = await logoutAdmin(c.env.DB, c.req.header("authorization"));
    // 未認証のログアウト試行は監査ログを量産できるため記録しない。
    if (!user) return c.json(error("UNAUTHORIZED", "認証が必要です。"), 401);
    await recordAdminAudit(c.env.DB, {
      eventType: "logout",
      resource: "auth",
      status: 200,
    });
    return c.json({ ok: true });
  } catch (cause) {
    const failure = authFailure(cause);
    return c.json(failure.body, failure.status);
  }
});

adminV1Routes.get("/auth/validate", async (c) => {
  try {
    const user = await validateAdmin(c.env.DB, c.req.header("authorization"));
    if (!user) return c.json(error("UNAUTHORIZED", "認証が必要です。"), 401);
    return c.json({ user });
  } catch (cause) {
    const failure = authFailure(cause);
    return c.json(failure.body, failure.status);
  }
});

adminV1Routes.use(
  "/admin/*",
  bodyLimit({
    maxSize: 512_000,
    onError: (c) => c.json(error("TOO_LARGE", "入力が長すぎます。"), 413),
  }),
);
// 管理リソースはすべてここでBearerトークンを検証してから処理する。
adminV1Routes.use("/admin/*", async (c, next) => {
  try {
    const user = await validateAdmin(c.env.DB, c.req.header("authorization"));
    if (!user) return c.json(error("UNAUTHORIZED", "認証が必要です。"), 401);
  } catch (cause) {
    const failure = authFailure(cause);
    return c.json(failure.body, failure.status);
  }
  return next();
});

// 監査ログ用に、作成リクエスト本文からID候補だけを取り出す。
// 形式の妥当性はrecordAdminAudit側で確認し、不正な値は保存しない。
function bodyId(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const id = (body as { id?: unknown }).id;
  return typeof id === "string" ? id : null;
}

async function readBody(c: Context<{ Bindings: { DB: D1Database } }>) {
  if (!c.req.header("content-type")?.startsWith("application/json"))
    return {
      failure: {
        status: 415 as const,
        body: error("UNSUPPORTED_MEDIA_TYPE", "JSONを送信してください。"),
      },
    };
  const body = await c.req.json().catch(() => null);
  if (body === null)
    return {
      failure: {
        status: 400 as const,
        body: error("INVALID_JSON", "JSONの形式が不正です。"),
      },
    };
  return { body };
}

// リソース名は許可リストで照合し、未知のリソースは404にする。
adminV1Routes.get("/admin/:resource", async (c) => {
  const resource = resourceOf(c.req.param("resource"));
  if (!resource)
    return c.json(error("NOT_FOUND", "対象が見つかりません。"), 404);
  try {
    return c.json(await listManagedContent(c.env.DB, resource));
  } catch (cause) {
    const failure = contentFailure(cause);
    return c.json(failure.body, failure.status);
  }
});

adminV1Routes.get("/admin/:resource/:id", async (c) => {
  const resource = resourceOf(c.req.param("resource"));
  if (!resource)
    return c.json(error("NOT_FOUND", "対象が見つかりません。"), 404);
  try {
    return c.json(
      await getManagedContent(c.env.DB, resource, c.req.param("id")),
    );
  } catch (cause) {
    const failure = contentFailure(cause);
    return c.json(failure.body, failure.status);
  }
});

adminV1Routes.post("/admin/:resource", async (c) => {
  const resource = resourceOf(c.req.param("resource"));
  if (!resource)
    return c.json(error("NOT_FOUND", "対象が見つかりません。"), 404);
  const input = await readBody(c);
  if (input.failure) return c.json(input.failure.body, input.failure.status);
  try {
    const created = await createManagedContent(c.env.DB, resource, input.body);
    await recordAdminAudit(c.env.DB, {
      eventType: "content_create",
      resource,
      resourceId: typeof created.id === "string" ? created.id : null,
      status: 201,
    });
    return c.json(created, 201);
  } catch (cause) {
    const failure = contentFailure(cause);
    await recordAdminAudit(c.env.DB, {
      eventType: "content_create",
      resource,
      resourceId: bodyId(input.body),
      status: failure.status,
    });
    return c.json(failure.body, failure.status);
  }
});

adminV1Routes.patch("/admin/:resource/:id", async (c) => {
  const resource = resourceOf(c.req.param("resource"));
  if (!resource)
    return c.json(error("NOT_FOUND", "対象が見つかりません。"), 404);
  const input = await readBody(c);
  if (input.failure) return c.json(input.failure.body, input.failure.status);
  try {
    const updated = await patchManagedContent(
      c.env.DB,
      resource,
      c.req.param("id"),
      input.body,
    );
    await recordAdminAudit(c.env.DB, {
      eventType: "content_update",
      resource,
      resourceId: c.req.param("id"),
      status: 200,
    });
    return c.json(updated);
  } catch (cause) {
    const failure = contentFailure(cause);
    await recordAdminAudit(c.env.DB, {
      eventType: "content_update",
      resource,
      resourceId: c.req.param("id"),
      status: failure.status,
    });
    return c.json(failure.body, failure.status);
  }
});
