import { readFile } from "node:fs/promises";
import * as v from "valibot";

const short = v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(200));
const schema = v.object({
  id: v.pipe(v.string(), v.regex(/^[a-z0-9-]{1,100}$/)),
  title: short,
  date: v.pipe(
    v.string(),
    v.regex(/^\d{4}-\d{2}-\d{2}$/),
    v.check(
      (value) =>
        Number.isFinite(Date.parse(value)) &&
        new Date(value).toISOString().slice(0, 10) === value,
    ),
  ),
  summary: v.optional(v.pipe(v.string(), v.maxLength(2000))),
  tags: v.optional(v.pipe(v.array(short), v.maxLength(30)), []),
  responsibilities: v.optional(v.pipe(v.array(short), v.maxLength(30)), []),
  thumbnail: v.optional(
    v.object({
      src: v.pipe(
        v.string(),
        v.url(),
        v.check((value) => new URL(value).protocol === "https:"),
      ),
      alt: v.string(),
      width: v.pipe(v.number(), v.integer(), v.minValue(1)),
      height: v.pipe(v.number(), v.integer(), v.minValue(1)),
    }),
  ),
  content: v.object({
    format: v.picklist(["markdown", "text"]),
    body: v.pipe(
      v.string(),
      v.maxLength(100000),
      v.check((value) => !value.includes("\0")),
    ),
  }),
  published: v.boolean(),
});
if (!process.argv[2])
  throw new Error(
    "Usage: node scripts/portfolio-sql.mjs content/portfolio.json > /tmp/portfolio-query.json",
  );
const data = v.parse(
  schema,
  JSON.parse(await readFile(process.argv[2], "utf8")),
);
const quote = (value) =>
  value == null ? "NULL" : `'${String(value).replaceAll("'", "''")}'`;
const values = [
  data.id,
  data.title,
  data.date,
  data.summary,
  JSON.stringify(data.tags),
  JSON.stringify(data.responsibilities),
  data.thumbnail ? JSON.stringify(data.thumbnail) : null,
  data.content.format,
  data.content.body,
  data.published ? 1 : 0,
];
const sql = `INSERT INTO portfolios (id,title,date,summary,tags,responsibilities,thumbnail,format,body,published) VALUES (${values.map(quote).join(",")}) ON CONFLICT(id) DO UPDATE SET title=excluded.title,date=excluded.date,summary=excluded.summary,tags=excluded.tags,responsibilities=excluded.responsibilities,thumbnail=excluded.thumbnail,format=excluded.format,body=excluded.body,published=excluded.published;`;
console.log(JSON.stringify([{ sql }]));
