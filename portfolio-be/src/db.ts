// D1（SQLite）のテーブル定義。公開コンテンツ・問い合わせ・管理認証を分けて持つ。
// 配列項目はJSON文字列、真偽値は0/1で保存し、API層で変換する。
import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
// submissionIdの一意制約が、問い合わせ再送時の二重保存防止の要になる。
export const contacts = sqliteTable("contacts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  submissionId: text("submission_id").unique(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  message: text("message").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const portfolios = sqliteTable("portfolios", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  date: text("date").notNull(),
  summary: text("summary"),
  tags: text("tags").notNull().default("[]"),
  responsibilities: text("responsibilities").notNull().default("[]"),
  thumbnail: text("thumbnail"),
  format: text("format", { enum: ["markdown", "text"] }).notNull(),
  body: text("body").notNull(),
  published: integer("published", { mode: "boolean" }).notNull().default(false),
});

export const profileEntries = sqliteTable("profile_entries", {
  id: text("id").primaryKey(),
  kind: text("kind", { enum: ["history", "career", "license"] }).notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date"),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  published: integer("published", { mode: "boolean" }).notNull().default(false),
});

export const profiles = sqliteTable("profiles", {
  id: text("id").primaryKey(),
  content: text("content").notNull(),
  hobbies: text("hobbies").notNull().default("[]"),
  favoriteFoods: text("favorite_foods").notNull().default("[]"),
  published: integer("published", { mode: "boolean" }).notNull().default(false),
});

export const skills = sqliteTable("skills", {
  id: text("id").primaryKey(),
  category: text("category", {
    enum: ["front", "back", "infra", "other"],
  }).notNull(),
  name: text("name").notNull(),
  rating: integer("rating").notNull(),
  description: text("description").notNull().default(""),
  icon: text("icon").notNull().default(""),
  // 実務経験・個人開発経験の区分。FEでラベル表示する。
  workExperience: integer("work_experience", { mode: "boolean" })
    .notNull()
    .default(false),
  personalExperience: integer("personal_experience", { mode: "boolean" })
    .notNull()
    .default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  published: integer("published", { mode: "boolean" }).notNull().default(false),
});

// 管理認証はパスワード・セッショントークンとも平文では保存せず、ハッシュのみ持つ。
export const adminUsers = sqliteTable("admin_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  disabled: integer("disabled", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at").notNull().default(sql`(unixepoch())`),
});

export const adminSessions = sqliteTable("admin_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => adminUsers.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
  createdAt: integer("created_at").notNull().default(sql`(unixepoch())`),
});

export const adminLoginAttempts = sqliteTable("admin_login_attempts", {
  keyHash: text("key_hash").primaryKey(),
  attempts: integer("attempts").notNull().default(0),
  windowStart: integer("window_start").notNull(),
});
