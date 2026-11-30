import { sValidator } from "@hono/standard-validator";
import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { contacts } from "./db";
import { portfolioRoutes } from "./routes/portfolios";
import { profileRoutes } from "./routes/profile";
import { contactSchema } from "./schema";

export type Bindings = {
  DB: D1Database;
  FE_ORIGIN: string;
  TURNSTILE_SECRET_KEY: string;
};
export const app = new Hono<{ Bindings: Bindings }>();
app.use("*", secureHeaders());
app.use("/api/*", (c, next) =>
  cors({
    origin: c.env.FE_ORIGIN,
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type"],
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
app.post(
  "/api/contact",
  sValidator("json", contactSchema, (result, c) => {
    if (!result.success)
      return c.json({ error: "入力内容を確認してください。" }, 400);
  }),
  async (c) => {
    const { turnstileToken, ...contact } = c.req.valid("json");
    if (!c.env.TURNSTILE_SECRET_KEY || !c.env.DB)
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
      await drizzle(c.env.DB).insert(contacts).values(contact).run();
      return c.json({ message: "お問い合わせを受け付けました。" }, 201);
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
app.route("/api/portfolios", portfolioRoutes);
app.route("/api", profileRoutes);
app.notFound((c) => c.json({ error: "Not found" }, 404));
app.onError((_error, c) => c.json({ error: "処理に失敗しました。" }, 500));
export default app;
