import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type Bindings, worker } from "../src/index";
import { type InternalBindings, internalApp } from "../src/internal";

afterEach(() => vi.restoreAllMocks());

describe("問い合わせ情報の保存期間", () => {
  it("受付から1年を過ぎた行だけを削除する", async () => {
    const sqlite = new DatabaseSync(":memory:");
    try {
      sqlite.exec(
        "CREATE TABLE contacts (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL)",
      );
      // 境界ちょうど（-1 year）の行は、挿入から削除までの間に秒が進むと
      // 削除対象に変わってしまうため、境界の前後1分で判定する
      sqlite.exec(
        "INSERT INTO contacts VALUES (1, datetime('now', '-1 year', '-1 minute'))",
      );
      sqlite.exec(
        "INSERT INTO contacts VALUES (2, datetime('now', '-1 year', '+1 minute'))",
      );
      sqlite.exec("INSERT INTO contacts VALUES (3, datetime('now'))");
      const db = {
        prepare: (query: string) => ({
          run: async () => ({
            meta: { changes: sqlite.prepare(query).run().changes },
          }),
        }),
      } as unknown as D1Database;
      const response = await internalApp.request(
        "/internal/contacts/expire",
        { method: "POST" },
        { DB: db } as InternalBindings,
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ deleted: 1 });
      expect(
        sqlite.prepare("SELECT id FROM contacts ORDER BY id").all(),
      ).toEqual([{ id: 2 }, { id: 3 }]);
    } finally {
      sqlite.close();
    }
  });

  it("DB障害時は失敗を返し、削除成功と報告しない", async () => {
    const db = {
      prepare: () => ({
        run: async () => {
          throw new Error("DB failure");
        },
      }),
    } as unknown as D1Database;
    const response = await internalApp.request(
      "/internal/contacts/expire",
      { method: "POST" },
      { DB: db } as InternalBindings,
    );
    expect(response.status).toBe(503);
  });

  it("日次実行は内部Workerだけを呼び、削除件数だけを記録する", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ deleted: 3 }))
      .mockResolvedValueOnce(Response.json({ sessions: 2, attempts: 1 }));
    await worker.scheduled(
      {} as ScheduledController,
      { INTERNAL: { fetch }, ADMIN_API_ENABLED: "true" } as unknown as Bindings,
    );
    expect(fetch).toHaveBeenCalledWith(
      "https://internal/internal/contacts/expire",
      { method: "POST" },
    );
    expect(fetch).toHaveBeenCalledWith(
      "https://internal/internal/admin-auth/expire",
      { method: "POST" },
    );
    expect(info).toHaveBeenCalledWith(
      JSON.stringify({ stage: "contact-retention", status: "ok", deleted: 3 }),
    );
    expect(info).toHaveBeenCalledWith(
      JSON.stringify({
        stage: "admin-auth-retention",
        status: "ok",
        sessions: 2,
        attempts: 1,
      }),
    );
  });

  it("認証情報の整理に失敗したら日次実行を失敗にする", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "info").mockImplementation(() => {});
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ deleted: 0 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }));
    await expect(
      worker.scheduled(
        {} as ScheduledController,
        {
          INTERNAL: { fetch },
          ADMIN_API_ENABLED: "true",
        } as unknown as Bindings,
      ),
    ).rejects.toThrow("Admin auth cleanup failed");
    expect(error).toHaveBeenCalledWith(
      JSON.stringify({ stage: "admin-auth-retention", status: "failed" }),
    );
  });

  it("管理APIが無効なら認証用テーブルを参照しない", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const fetch = vi.fn().mockResolvedValue(Response.json({ deleted: 0 }));
    await worker.scheduled(
      {} as ScheduledController,
      {
        INTERNAL: { fetch },
        ADMIN_API_ENABLED: "false",
      } as unknown as Bindings,
    );
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("内部Workerの失敗時は日次実行を失敗にする", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 503 }));
    await expect(
      worker.scheduled(
        {} as ScheduledController,
        { INTERNAL: { fetch } } as unknown as Bindings,
      ),
    ).rejects.toThrow("Contact retention cleanup failed");
  });

  it("内部Workerへの接続障害も失敗として記録する", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetch = vi.fn().mockRejectedValue(new Error("connection failed"));
    await expect(
      worker.scheduled(
        {} as ScheduledController,
        { INTERNAL: { fetch } } as unknown as Bindings,
      ),
    ).rejects.toThrow("Contact retention cleanup failed");
    expect(error).toHaveBeenCalledWith(
      JSON.stringify({ stage: "contact-retention", status: "failed" }),
    );
  });
});
