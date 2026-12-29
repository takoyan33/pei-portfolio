// 内部Worker。公開URLは無効化し、GatewayからのService Binding経由でのみ
// 到達できる。DB Bindingを持つのはこちらだけなので、公開・管理・
// 問い合わせ保存の実処理を担う。
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import * as v from "valibot";
import { portfolioRoutes } from "./routes/portfolios";
import { profileRoutes } from "./routes/profile";
import { adminV1Routes } from "./routes/v1-admin";
import { publicV1Routes } from "./routes/v1-public";
import { storedContactSchema } from "./schema";
import { purgeAdminAuth } from "./services/admin-auth";

export type InternalBindings = { DB: D1Database };
export const internalApp = new Hono<{ Bindings: InternalBindings }>();
internalApp.use("/internal/contact", bodyLimit({ maxSize: 24000 }));
internalApp.use("*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  await next();
});
// submissionIdを冪等キーとして保存し、再送でも二重保存しない。
// 保存済み内容と一致すれば成功を返し、内容が違う再送だけ409にする。
internalApp.post("/internal/contact", async (c) => {
  const parsed = v.safeParse(
    storedContactSchema,
    await c.req.json().catch(() => null),
  );
  if (!parsed.success)
    return c.json({ error: "入力内容を確認してください。" }, 400);
  const { submissionId, name, email, message } = parsed.output;
  try {
    // D1 batch is transactional: concurrent retries cannot create duplicates.
    const results = await c.env.DB.batch<{
      name: string;
      email: string;
      message: string;
    }>([
      c.env.DB.prepare(
        "INSERT INTO contacts(submission_id,name,email,message) VALUES(?,?,?,?) ON CONFLICT(submission_id) DO NOTHING",
      ).bind(submissionId, name, email, message),
      c.env.DB.prepare(
        "SELECT name,email,message FROM contacts WHERE submission_id = ?",
      ).bind(submissionId),
    ]);
    const row = results[1].results[0];
    if (!row) throw new Error("Missing receipt");
    if (row.name !== name || row.email !== email || row.message !== message)
      return c.json(
        {
          error:
            "同じ受付番号で内容が変更されています。入力内容を確認してください。",
        },
        409,
      );
    // 受付番号は冪等キー（submissionId）をそのまま返す。再送でも同じ番号になる。
    return c.json(
      { message: "お問い合わせを受け付けました。", receiptId: submissionId },
      201,
    );
  } catch {
    return c.json(
      {
        error:
          "受付状況を確認できません。同じ内容で時間をおいて再試行してください。",
      },
      503,
    );
  }
});
// 問い合わせは保存から1年で削除する（保持期間の上限）。
internalApp.post("/internal/contacts/expire", async (c) => {
  try {
    const result = await c.env.DB.prepare(
      "DELETE FROM contacts WHERE created_at < datetime('now', '-1 year')",
    ).run();
    return c.json({ deleted: result.meta.changes });
  } catch {
    return c.json({ error: "期限切れデータを削除できません。" }, 503);
  }
});
internalApp.post("/internal/admin-auth/expire", async (c) => {
  try {
    return c.json(await purgeAdminAuth(c.env.DB));
  } catch {
    return c.json({ error: "認証情報を整理できません。" }, 503);
  }
});
// 公開・管理ルートは内部Worker側に集約し、Gatewayは転送可否だけを判定する。
internalApp.route("/api/portfolios", portfolioRoutes);
internalApp.route("/api", profileRoutes);
internalApp.route("/api/v1", publicV1Routes);
internalApp.route("/api/v1", adminV1Routes);
internalApp.notFound((c) => c.json({ error: "Not found" }, 404));
internalApp.onError((_error, c) =>
  c.json({ error: "処理に失敗しました。" }, 500),
);
export default internalApp;
