import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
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
  sortOrder: integer("sort_order").notNull().default(0),
  published: integer("published", { mode: "boolean" }).notNull().default(false),
});
