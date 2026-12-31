// 管理API用のコンテンツCRUD。リソースごとの入力スキーマと
// テーブル対応（resourceConfig）をここに集約する。
import * as v from "valibot";

const id = v.pipe(v.string(), v.regex(/^[a-z0-9-]{1,100}$/));
const shortText = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(1),
  v.maxLength(200),
);
const month = v.pipe(v.string(), v.regex(/^\d{4}-(0[1-9]|1[0-2])$/));
const date = v.pipe(
  v.string(),
  v.isoDate(),
  v.check((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() + 1 === month &&
      parsed.getUTCDate() === day
    );
  }),
);
const strings = v.pipe(
  v.array(v.pipe(v.string(), v.maxLength(100))),
  v.maxLength(30),
);
const imagePath = v.pipe(
  v.string(),
  v.check((value) =>
    value.startsWith("/") && !value.startsWith("//") && !value.includes("..")
      ? true
      : /^https:\/\/to-you-design\.vercel\.app\//.test(value),
  ),
);

const schemas = {
  portfolios: v.strictObject({
    id,
    title: shortText,
    date,
    summary: v.optional(v.pipe(v.string(), v.maxLength(500))),
    tags: strings,
    responsibilities: strings,
    thumbnail: v.optional(
      v.strictObject({
        src: imagePath,
        alt: v.pipe(v.string(), v.maxLength(200)),
        width: v.pipe(v.number(), v.integer(), v.minValue(1)),
        height: v.pipe(v.number(), v.integer(), v.minValue(1)),
      }),
    ),
    content: v.strictObject({
      format: v.picklist(["markdown", "text"]),
      body: v.pipe(v.string(), v.maxLength(100000)),
    }),
    published: v.boolean(),
  }),
  histories: v.strictObject({
    id,
    startDate: month,
    endDate: v.optional(v.nullable(month)),
    title: shortText,
    description: v.pipe(v.string(), v.maxLength(10000)),
    published: v.boolean(),
  }),
  jobs: v.strictObject({
    id,
    startDate: month,
    endDate: v.optional(v.nullable(month)),
    title: shortText,
    description: v.pipe(v.string(), v.maxLength(10000)),
    published: v.boolean(),
  }),
  licenses: v.strictObject({
    id,
    name: shortText,
    acquiredAt: month,
    published: v.boolean(),
  }),
  profiles: v.strictObject({
    id,
    content: v.pipe(v.string(), v.maxLength(10000)),
    hobbies: strings,
    favoriteFoods: strings,
    published: v.boolean(),
  }),
  front_skills: skillSchema(),
  back_skills: skillSchema(),
  infra_skills: skillSchema(),
  other_skills: skillSchema(),
} as const;

function skillSchema() {
  return v.strictObject({
    id,
    name: shortText,
    rating: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(4)),
    description: v.pipe(v.string(), v.maxLength(2000)),
    icon: v.pipe(v.string(), v.regex(/^[a-z0-9/_-]+\.svg$/)),
    workExperience: v.boolean(),
    personalExperience: v.boolean(),
    sortOrder: v.pipe(v.number(), v.integer()),
    published: v.boolean(),
  });
}

export type ContentResource = keyof typeof schemas;
export type ContentErrorCode =
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "ID_CONFLICT"
  | "UNAVAILABLE";

export class ContentError extends Error {
  constructor(readonly code: ContentErrorCode) {
    super(code);
  }
}

// histories/jobs/licenses等は同一テーブルを判別列（kind/category）で分ける。
// テーブル名・並び順はこの固定定義からのみ組み立て、入力値をSQLへ埋め込まない。
const resourceConfig: Record<
  ContentResource,
  {
    table: string;
    discriminator?: { column: string; value: string };
    order: string;
  }
> = {
  portfolios: { table: "portfolios", order: "date DESC, id ASC" },
  histories: {
    table: "profile_entries",
    discriminator: { column: "kind", value: "history" },
    order: "start_date DESC, id ASC",
  },
  jobs: {
    table: "profile_entries",
    discriminator: { column: "kind", value: "career" },
    order: "start_date DESC, id ASC",
  },
  licenses: {
    table: "profile_entries",
    discriminator: { column: "kind", value: "license" },
    order: "start_date DESC, id ASC",
  },
  profiles: { table: "profiles", order: "id ASC" },
  front_skills: {
    table: "skills",
    discriminator: { column: "category", value: "front" },
    order: "sort_order ASC, id ASC",
  },
  back_skills: {
    table: "skills",
    discriminator: { column: "category", value: "back" },
    order: "sort_order ASC, id ASC",
  },
  infra_skills: {
    table: "skills",
    discriminator: { column: "category", value: "infra" },
    order: "sort_order ASC, id ASC",
  },
  other_skills: {
    table: "skills",
    discriminator: { column: "category", value: "other" },
    order: "sort_order ASC, id ASC",
  },
};

const columnNames: Record<string, string> = {
  id: "id",
  title: "title",
  date: "date",
  summary: "summary",
  tags: "tags",
  responsibilities: "responsibilities",
  thumbnail: "thumbnail",
  startDate: "start_date",
  endDate: "end_date",
  description: "description",
  acquiredAt: "start_date",
  name: "name",
  content: "content",
  hobbies: "hobbies",
  favoriteFoods: "favorite_foods",
  rating: "rating",
  icon: "icon",
  workExperience: "work_experience",
  personalExperience: "personal_experience",
  sortOrder: "sort_order",
  published: "published",
};

type SqlValue = string | number | null;
type DbRow = Record<string, SqlValue>;

function inputColumns(
  resource: ContentResource,
  data: Record<string, unknown>,
) {
  const result: [string, SqlValue][] = [];
  for (const [key, value] of Object.entries(data)) {
    if (key === "content" && resource === "portfolios") {
      const content = value as { format: string; body: string };
      result.push(["format", content.format], ["body", content.body]);
      continue;
    }
    const column =
      resource === "licenses" && key === "name" ? "title" : columnNames[key];
    if (!column || value === undefined) continue;
    result.push([
      column,
      Array.isArray(value) || (value !== null && typeof value === "object")
        ? JSON.stringify(value)
        : typeof value === "boolean"
          ? Number(value)
          : (value as SqlValue),
    ]);
  }
  return result;
}

function fromRow(resource: ContentResource, row: DbRow) {
  const published = row.published === 1;
  if (resource === "portfolios")
    return {
      id: row.id,
      title: row.title,
      date: row.date,
      summary: row.summary ?? undefined,
      tags: JSON.parse(String(row.tags)),
      responsibilities: JSON.parse(String(row.responsibilities)),
      thumbnail: row.thumbnail ? JSON.parse(String(row.thumbnail)) : undefined,
      content: { format: row.format, body: row.body },
      published,
    };
  if (resource === "licenses")
    return {
      id: row.id,
      name: row.title,
      acquiredAt: row.start_date,
      published,
    };
  if (resource === "histories" || resource === "jobs")
    return {
      id: row.id,
      startDate: row.start_date,
      endDate: row.end_date ?? undefined,
      title: row.title,
      description: row.description,
      published,
    };
  if (resource === "profiles")
    return {
      id: row.id,
      content: row.content,
      hobbies: JSON.parse(String(row.hobbies)),
      favoriteFoods: JSON.parse(String(row.favorite_foods)),
      published,
    };
  return {
    id: row.id,
    category: row.category,
    name: row.name,
    rating: row.rating,
    description: row.description,
    icon: row.icon,
    workExperience: row.work_experience === 1,
    personalExperience: row.personal_experience === 1,
    sortOrder: row.sort_order,
    published,
  };
}

// PATCHでは空更新とid変更を禁止する（idはURL側で固定）。
function parseInput(resource: ContentResource, input: unknown, patch: boolean) {
  const schema = patch ? v.partial(schemas[resource]) : schemas[resource];
  const result = v.safeParse(schema, input);
  if (
    !result.success ||
    (patch &&
      (Object.keys(result.output).length === 0 ||
        Object.hasOwn(result.output, "id")))
  )
    throw new ContentError("INVALID_INPUT");
  return result.output as Record<string, unknown>;
}

// DBエラーの詳細は返さず、制約違反の種類だけをAPIエラーへ写す。
function mapDbError(error: unknown): never {
  if (error instanceof ContentError) throw error;
  const message = error instanceof Error ? error.message : "";
  if (/UNIQUE constraint failed|PRIMARY KEY constraint failed/.test(message))
    throw new ContentError("ID_CONFLICT");
  if (/CHECK constraint failed|NOT NULL constraint failed/.test(message))
    throw new ContentError("INVALID_INPUT");
  throw new ContentError("UNAVAILABLE");
}

// Only the private Worker may call these functions. Do not add public routes
// until gateway authentication and authorization are implemented.
export async function listManagedContent(
  db: D1Database,
  resource: ContentResource,
) {
  const config = resourceConfig[resource];
  const where = config.discriminator
    ? `WHERE ${config.discriminator.column} = ?`
    : "";
  try {
    const rows = await db
      .prepare(
        `SELECT * FROM ${config.table} ${where} ORDER BY ${config.order}`,
      )
      .bind(...(config.discriminator ? [config.discriminator.value] : []))
      .all<DbRow>();
    const items = rows.results.map((row) => fromRow(resource, row));
    return { items, total: items.length };
  } catch (error) {
    mapDbError(error);
  }
}

export async function getManagedContent(
  db: D1Database,
  resource: ContentResource,
  itemId: string,
) {
  if (!validId(itemId)) throw new ContentError("NOT_FOUND");
  const config = resourceConfig[resource];
  const where = config.discriminator
    ? `id = ? AND ${config.discriminator.column} = ?`
    : "id = ?";
  try {
    const rows = await db
      .prepare(`SELECT * FROM ${config.table} WHERE ${where} LIMIT 1`)
      .bind(
        itemId,
        ...(config.discriminator ? [config.discriminator.value] : []),
      )
      .all<DbRow>();
    if (!rows.results[0]) throw new ContentError("NOT_FOUND");
    return fromRow(resource, rows.results[0]);
  } catch (error) {
    mapDbError(error);
  }
}

export async function createManagedContent(
  db: D1Database,
  resource: ContentResource,
  input: unknown,
) {
  const data = parseInput(resource, input, false);
  const config = resourceConfig[resource];
  const columns = inputColumns(resource, data);
  if (config.discriminator)
    columns.push([config.discriminator.column, config.discriminator.value]);
  try {
    await db
      .prepare(
        `INSERT INTO ${config.table} (${columns.map(([column]) => column).join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`,
      )
      .bind(...columns.map(([, value]) => value))
      .run();
    return await getManagedContent(db, resource, String(data.id));
  } catch (error) {
    mapDbError(error);
  }
}

export async function patchManagedContent(
  db: D1Database,
  resource: ContentResource,
  itemId: string,
  input: unknown,
) {
  if (!validId(itemId)) throw new ContentError("NOT_FOUND");
  const data = parseInput(resource, input, true);
  const config = resourceConfig[resource];
  const columns = inputColumns(resource, data);
  const where = config.discriminator
    ? `id = ? AND ${config.discriminator.column} = ?`
    : "id = ?";
  try {
    const result = await db
      .prepare(
        `UPDATE ${config.table} SET ${columns.map(([column]) => `${column} = ?`).join(", ")} WHERE ${where}`,
      )
      .bind(
        ...columns.map(([, value]) => value),
        itemId,
        ...(config.discriminator ? [config.discriminator.value] : []),
      )
      .run();
    if (result.meta.changes === 0) throw new ContentError("NOT_FOUND");
    return await getManagedContent(db, resource, itemId);
  } catch (error) {
    mapDbError(error);
  }
}

function validId(value: string) {
  return /^[a-z0-9-]{1,100}$/.test(value);
}
