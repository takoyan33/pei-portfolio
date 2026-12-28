// 旧公開API。経歴・職歴・資格を同一テーブルからkindで切り分けて返す。
// 資格だけFE向けに項目名を変える（acquiredAt / name）。
import { and, asc, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import { profileEntries } from "../db";
import type { InternalBindings as Bindings } from "../internal";
export const profileRoutes = new Hono<{ Bindings: Bindings }>();
for (const [path, kind] of [
  ["/histories", "history"],
  ["/job", "career"],
  ["/licenses", "license"],
] as const) {
  profileRoutes.get(path, async (c) => {
    c.header("Cache-Control", "no-store");
    try {
      const rows = await drizzle(c.env.DB)
        .select({
          id: profileEntries.id,
          startDate: profileEntries.startDate,
          endDate: profileEntries.endDate,
          title: profileEntries.title,
          description: profileEntries.description,
        })
        .from(profileEntries)
        .where(
          and(
            eq(profileEntries.published, true),
            eq(profileEntries.kind, kind),
          ),
        )
        .orderBy(desc(profileEntries.startDate), asc(profileEntries.id));
      return c.json({
        items: rows.map((row) =>
          kind === "license"
            ? { id: row.id, acquiredAt: row.startDate, name: row.title }
            : { ...row, endDate: row.endDate ?? undefined },
        ),
      });
    } catch {
      return c.json(
        {
          error: {
            code: "UNAVAILABLE",
            message: "プロフィール情報を取得できません。",
          },
        },
        503,
      );
    }
  });
}
