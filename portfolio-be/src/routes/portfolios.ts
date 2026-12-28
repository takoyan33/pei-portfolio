// 旧公開API（/api/portfolios）。公開済み（published）の制作実績だけを返す。
import { and, asc, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import * as v from "valibot";
import { portfolios } from "../db";
import type { InternalBindings as Bindings } from "../internal";

const fields = {
  id: portfolios.id,
  title: portfolios.title,
  date: portfolios.date,
  summary: portfolios.summary,
  tags: portfolios.tags,
  responsibilities: portfolios.responsibilities,
  thumbnail: portfolios.thumbnail,
};
const thumbnailSchema = v.object({
  src: v.string(),
  alt: v.string(),
  width: v.number(),
  height: v.number(),
});
// DB内のJSON文字列（タグ等）を検証しながらAPI応答の形へ変換する。
function summary(row: {
  id: string;
  title: string;
  date: string;
  summary: string | null;
  tags: string;
  responsibilities: string;
  thumbnail: string | null;
}) {
  return {
    id: row.id,
    title: row.title,
    date: row.date,
    summary: row.summary ?? undefined,
    tags: v.parse(v.array(v.string()), JSON.parse(row.tags)),
    responsibilities: v.parse(
      v.array(v.string()),
      JSON.parse(row.responsibilities),
    ),
    thumbnail: row.thumbnail
      ? v.parse(thumbnailSchema, JSON.parse(row.thumbnail))
      : undefined,
  };
}
export const portfolioRoutes = new Hono<{ Bindings: Bindings }>();
portfolioRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  await next();
});
// 一覧では本文を返さず、詳細取得時のみ本文を含める。
portfolioRoutes.get("/", async (c) => {
  const values = c.req.queries("order") ?? [];
  const order = values[0] ?? "new";
  if (values.length > 1 || !["new", "old"].includes(order))
    return c.json(
      { error: { code: "INVALID_ORDER", message: "並び順が不正です。" } },
      400,
    );
  try {
    const rows = await drizzle(c.env.DB)
      .select(fields)
      .from(portfolios)
      .where(eq(portfolios.published, true))
      .orderBy(
        order === "old" ? asc(portfolios.date) : desc(portfolios.date),
        asc(portfolios.id),
      );
    return c.json({ items: rows.map(summary), total: rows.length });
  } catch {
    return c.json(
      { error: { code: "UNAVAILABLE", message: "制作実績を取得できません。" } },
      503,
    );
  }
});
portfolioRoutes.get("/:id", async (c) => {
  const id = c.req.param("id");
  if (!/^[a-z0-9-]{1,100}$/.test(id))
    return c.json(
      { error: { code: "NOT_FOUND", message: "制作実績が見つかりません。" } },
      404,
    );
  try {
    const [row] = await drizzle(c.env.DB)
      .select({ ...fields, format: portfolios.format, body: portfolios.body })
      .from(portfolios)
      .where(and(eq(portfolios.id, id), eq(portfolios.published, true)))
      .limit(1);
    if (!row)
      return c.json(
        { error: { code: "NOT_FOUND", message: "制作実績が見つかりません。" } },
        404,
      );
    return c.json({
      ...summary(row),
      content: { format: row.format, body: row.body },
    });
  } catch {
    return c.json(
      { error: { code: "UNAVAILABLE", message: "制作実績を取得できません。" } },
      503,
    );
  }
});
