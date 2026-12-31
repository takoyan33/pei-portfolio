import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ContentError,
  type ContentResource,
  createManagedContent,
  getManagedContent,
  listManagedContent,
  patchManagedContent,
} from "../src/services/content-admin";

let sqlite: DatabaseSync;
let db: D1Database;

beforeEach(() => {
  sqlite = new DatabaseSync(":memory:");
  for (const file of [
    "../migrations/0002_portfolios.sql",
    "../migrations/0003_profile.sql",
    "../migrations/0007_content_read.sql",
    "../migrations/0028_add_skill_experience_labels.sql",
    "../samples/v1-public.sql",
  ]) {
    sqlite.exec(readFileSync(new URL(file, import.meta.url), "utf8"));
  }
  db = {
    prepare: (query: string) => ({
      bind: (...values: (string | number | null)[]) => ({
        all: async () => ({
          results: sqlite.prepare(query).all(...values),
          success: true,
          meta: {},
        }),
        run: async () => ({
          success: true,
          meta: { changes: sqlite.prepare(query).run(...values).changes },
        }),
      }),
    }),
  } as unknown as D1Database;
});
afterEach(() => sqlite.close());

const inputs: [ContentResource, Record<string, unknown>][] = [
  [
    "portfolios",
    {
      id: "new-portfolio",
      title: "新しい制作実績",
      date: "2026-12-01",
      summary: "概要",
      tags: ["Hono"],
      responsibilities: ["実装"],
      content: { format: "markdown", body: "## 内容" },
      published: false,
    },
  ],
  [
    "histories",
    {
      id: "new-history",
      startDate: "2026-01",
      title: "新しい経歴",
      description: "説明",
      published: false,
    },
  ],
  [
    "jobs",
    {
      id: "new-job",
      startDate: "2026-02",
      title: "新しい職歴",
      description: "説明",
      published: false,
    },
  ],
  [
    "licenses",
    {
      id: "new-license",
      name: "新しい資格",
      acquiredAt: "2026-03",
      published: false,
    },
  ],
  [
    "profiles",
    {
      id: "new-profile",
      content: "自己紹介",
      hobbies: ["読書"],
      favoriteFoods: ["豚丼"],
      published: false,
    },
  ],
  ...(
    [
      ["front_skills", "front"],
      ["back_skills", "back"],
      ["infra_skills", "infra"],
      ["other_skills", "other"],
    ] as const
  ).map(([resource, category]): [ContentResource, Record<string, unknown>] => [
    resource,
    {
      id: `new-${category}`,
      name: `新しい${category}スキル`,
      rating: 2,
      description: "説明",
      icon: `${category}/sample.svg`,
      workExperience: true,
      personalExperience: false,
      sortOrder: 3,
      published: false,
    },
  ]),
];

describe("非公開Worker用コンテンツ管理サービス", () => {
  it.each(inputs)(
    "%sの下書きを作成・取得・部分更新できる",
    async (resource, input) => {
      const created = await createManagedContent(db, resource, input);
      expect(created).toMatchObject({ id: input.id, published: false });
      const list = await listManagedContent(db, resource);
      expect(list.items).toContainEqual(created);
      expect(list.total).toBe(list.items.length);
      const updated = await patchManagedContent(
        db,
        resource,
        String(input.id),
        {
          published: true,
        },
      );
      expect(updated).toMatchObject({ id: input.id, published: true });
      expect(await getManagedContent(db, resource, String(input.id))).toEqual(
        updated,
      );
    },
  );

  it("同じテーブル内の分類を取り違えず、別分類の更新を拒否する", async () => {
    await createManagedContent(db, "front_skills", inputs[5][1]);
    await expect(
      getManagedContent(db, "back_skills", "new-front"),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      patchManagedContent(db, "back_skills", "new-front", { rating: 4 }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(
      await getManagedContent(db, "front_skills", "new-front"),
    ).toMatchObject({
      rating: 2,
    });
    await createManagedContent(db, "histories", inputs[1][1]);
    await expect(
      getManagedContent(db, "jobs", "new-history"),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("入力不備・ID変更・空の更新・重複IDを拒否する", async () => {
    await expect(
      createManagedContent(db, "portfolios", {
        ...inputs[0][1],
        date: "2026-02-31",
      }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(
      createManagedContent(db, "front_skills", { ...inputs[5][1], rating: 9 }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(
      createManagedContent(db, "portfolios", {
        ...inputs[0][1],
        thumbnail: { src: "javascript:alert(1)", alt: "", width: 1, height: 1 },
      }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await createManagedContent(db, "profiles", inputs[4][1]);
    await expect(
      createManagedContent(db, "profiles", inputs[4][1]),
    ).rejects.toMatchObject({
      code: "ID_CONFLICT",
    });
    await expect(
      patchManagedContent(db, "profiles", "new-profile", {}),
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
    await expect(
      patchManagedContent(db, "profiles", "new-profile", { id: "changed" }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
    await expect(
      patchManagedContent(db, "front_skills", "sample-v1-front", {
        category: "back",
      }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("D1障害を内部エラーとして区別する", async () => {
    sqlite.exec("DROP TABLE profiles");
    await expect(listManagedContent(db, "profiles")).rejects.toMatchObject({
      code: "UNAVAILABLE",
    });
    await expect(
      createManagedContent(db, "profiles", inputs[4][1]),
    ).rejects.toBeInstanceOf(ContentError);
  });
});
