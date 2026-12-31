// v1公開API。すべてのリソースで公開済み（published）の行だけを返し、
// 未公開データは一覧から除き、詳細取得では存在しないものとして404にする。
import { and, asc, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import * as v from "valibot";
import { portfolios, profileEntries, profiles, skills } from "../db";
import type { InternalBindings as Bindings } from "../internal";

export const publicV1Routes = new Hono<{ Bindings: Bindings }>();

const notFound = {
  error: { code: "NOT_FOUND", message: "情報が見つかりません。" },
};
const unavailable = {
  error: { code: "UNAVAILABLE", message: "情報を取得できません。" },
};
const validId = (id: string) => /^[a-z0-9-]{1,100}$/.test(id);
const stringArray = v.array(v.string());
const thumbnailSchema = v.object({
  src: v.string(),
  alt: v.string(),
  width: v.number(),
  height: v.number(),
});

const portfolioFields = {
  id: portfolios.id,
  title: portfolios.title,
  date: portfolios.date,
  summary: portfolios.summary,
  tags: portfolios.tags,
  responsibilities: portfolios.responsibilities,
  thumbnail: portfolios.thumbnail,
};

// JSON文字列で保存された配列・サムネイルは、応答前に形を検証する。
function portfolioSummary(row: {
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
    tags: v.parse(stringArray, JSON.parse(row.tags)),
    responsibilities: v.parse(stringArray, JSON.parse(row.responsibilities)),
    thumbnail: row.thumbnail
      ? v.parse(thumbnailSchema, JSON.parse(row.thumbnail))
      : undefined,
    published: true,
  };
}

publicV1Routes.get("/portfolios", async (c) => {
  const values = c.req.queries("order") ?? [];
  const order = values[0] ?? "new";
  if (values.length > 1 || !["new", "old"].includes(order))
    return c.json(
      { error: { code: "INVALID_ORDER", message: "並び順が不正です。" } },
      400,
    );
  try {
    const rows = await drizzle(c.env.DB)
      .select(portfolioFields)
      .from(portfolios)
      .where(eq(portfolios.published, true))
      .orderBy(
        order === "old" ? asc(portfolios.date) : desc(portfolios.date),
        asc(portfolios.id),
      );
    return c.json({ items: rows.map(portfolioSummary), total: rows.length });
  } catch {
    return c.json(unavailable, 503);
  }
});

publicV1Routes.get("/portfolios/:id", async (c) => {
  const id = c.req.param("id");
  if (!validId(id)) return c.json(notFound, 404);
  try {
    const [row] = await drizzle(c.env.DB)
      .select({
        ...portfolioFields,
        format: portfolios.format,
        body: portfolios.body,
      })
      .from(portfolios)
      .where(and(eq(portfolios.id, id), eq(portfolios.published, true)))
      .limit(1);
    if (!row) return c.json(notFound, 404);
    return c.json({
      ...portfolioSummary(row),
      content: { format: row.format, body: row.body },
    });
  } catch {
    return c.json(unavailable, 503);
  }
});

// 経歴・職歴・資格は同一テーブルをkindで切り分ける。
for (const [path, kind] of [
  ["histories", "history"],
  ["jobs", "career"],
  ["licenses", "license"],
] as const) {
  const fields = {
    id: profileEntries.id,
    startDate: profileEntries.startDate,
    endDate: profileEntries.endDate,
    title: profileEntries.title,
    description: profileEntries.description,
  };
  const toItem = (row: {
    id: string;
    startDate: string;
    endDate: string | null;
    title: string;
    description: string;
  }) =>
    kind === "license"
      ? {
          id: row.id,
          name: row.title,
          acquiredAt: row.startDate,
          published: true,
        }
      : {
          id: row.id,
          startDate: row.startDate,
          endDate: row.endDate ?? undefined,
          title: row.title,
          description: row.description,
          published: true,
        };
  publicV1Routes.get(`/${path}`, async (c) => {
    try {
      const rows = await drizzle(c.env.DB)
        .select(fields)
        .from(profileEntries)
        .where(
          and(
            eq(profileEntries.published, true),
            eq(profileEntries.kind, kind),
          ),
        )
        .orderBy(desc(profileEntries.startDate), asc(profileEntries.id));
      return c.json({ items: rows.map(toItem), total: rows.length });
    } catch {
      return c.json(unavailable, 503);
    }
  });
  publicV1Routes.get(`/${path}/:id`, async (c) => {
    const id = c.req.param("id");
    if (!validId(id)) return c.json(notFound, 404);
    try {
      const [row] = await drizzle(c.env.DB)
        .select(fields)
        .from(profileEntries)
        .where(
          and(
            eq(profileEntries.id, id),
            eq(profileEntries.kind, kind),
            eq(profileEntries.published, true),
          ),
        )
        .limit(1);
      return row ? c.json(toItem(row)) : c.json(notFound, 404);
    } catch {
      return c.json(unavailable, 503);
    }
  });
}

const profileFields = {
  id: profiles.id,
  content: profiles.content,
  hobbies: profiles.hobbies,
  favoriteFoods: profiles.favoriteFoods,
};
function profileItem(row: {
  id: string;
  content: string;
  hobbies: string;
  favoriteFoods: string;
}) {
  return {
    id: row.id,
    content: row.content,
    hobbies: v.parse(stringArray, JSON.parse(row.hobbies)),
    favoriteFoods: v.parse(stringArray, JSON.parse(row.favoriteFoods)),
    published: true,
  };
}
publicV1Routes.get("/profiles", async (c) => {
  try {
    const rows = await drizzle(c.env.DB)
      .select(profileFields)
      .from(profiles)
      .where(eq(profiles.published, true))
      .orderBy(asc(profiles.id));
    return c.json({ items: rows.map(profileItem), total: rows.length });
  } catch {
    return c.json(unavailable, 503);
  }
});
publicV1Routes.get("/profiles/:id", async (c) => {
  const id = c.req.param("id");
  if (!validId(id)) return c.json(notFound, 404);
  try {
    const [row] = await drizzle(c.env.DB)
      .select(profileFields)
      .from(profiles)
      .where(and(eq(profiles.id, id), eq(profiles.published, true)))
      .limit(1);
    return row ? c.json(profileItem(row)) : c.json(notFound, 404);
  } catch {
    return c.json(unavailable, 503);
  }
});

publicV1Routes.get("/skills", async (c) => {
  try {
    const rows = await drizzle(c.env.DB)
      .select()
      .from(skills)
      .where(eq(skills.published, true))
      .orderBy(asc(skills.sortOrder), asc(skills.id));
    return c.json({ items: rows, total: rows.length });
  } catch {
    return c.json(unavailable, 503);
  }
});

// スキルはカテゴリ別エンドポイントに分け、categoryはURL側で固定する。
for (const [path, category] of [
  ["front_skills", "front"],
  ["back_skills", "back"],
  ["infra_skills", "infra"],
  ["other_skills", "other"],
] as const) {
  const fields = {
    id: skills.id,
    name: skills.name,
    rating: skills.rating,
    description: skills.description,
    icon: skills.icon,
    workExperience: skills.workExperience,
    personalExperience: skills.personalExperience,
    sortOrder: skills.sortOrder,
  };
  const toItem = (row: {
    id: string;
    name: string;
    rating: number;
    description: string;
    icon: string;
    workExperience: boolean;
    personalExperience: boolean;
    sortOrder: number;
  }) => ({ ...row, category, published: true });
  publicV1Routes.get(`/${path}`, async (c) => {
    try {
      const rows = await drizzle(c.env.DB)
        .select(fields)
        .from(skills)
        .where(and(eq(skills.published, true), eq(skills.category, category)))
        .orderBy(asc(skills.sortOrder), asc(skills.id));
      return c.json({ items: rows.map(toItem), total: rows.length });
    } catch {
      return c.json(unavailable, 503);
    }
  });
  publicV1Routes.get(`/${path}/:id`, async (c) => {
    const id = c.req.param("id");
    if (!validId(id)) return c.json(notFound, 404);
    try {
      const [row] = await drizzle(c.env.DB)
        .select(fields)
        .from(skills)
        .where(
          and(
            eq(skills.id, id),
            eq(skills.category, category),
            eq(skills.published, true),
          ),
        )
        .limit(1);
      return row ? c.json(toItem(row)) : c.json(notFound, 404);
    } catch {
      return c.json(unavailable, 503);
    }
  });
}
