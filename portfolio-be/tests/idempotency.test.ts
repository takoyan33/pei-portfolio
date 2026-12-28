import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { internalApp } from "../src/internal";

let db: DatabaseSync;
let env: { DB: D1Database };
const input = {
  submissionId: "12345678-1234-4123-8123-123456789012",
  name: "Pei",
  email: "pei@example.com",
  message: "お問い合わせのテストです。",
};
beforeEach(() => {
  db = new DatabaseSync(":memory:");
  db.exec(
    readFileSync(
      new URL("../migrations/0001_create_contacts.sql", import.meta.url),
      "utf8",
    ),
  );
  db.exec(
    "INSERT INTO contacts(name,email,message) VALUES('Legacy','legacy@example.com','existing row')",
  );
  db.exec(
    readFileSync(
      new URL("../migrations/0004_contact_submission_id.sql", import.meta.url),
      "utf8",
    ),
  );
  env = {
    DB: {
      prepare: (sql: string) => ({
        bind: (...params: (string | number)[]) => ({ sql, params }),
      }),
      batch: async (
        statements: { sql: string; params: (string | number)[] }[],
      ) => {
        db.exec("BEGIN");
        try {
          const results = statements.map(({ sql, params }) => ({
            results: db.prepare(sql).all(...params),
          }));
          db.exec("COMMIT");
          return results;
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      },
    } as unknown as D1Database,
  };
});
afterEach(() => db.close());
function send(body: unknown = input) {
  return internalApp.request(
    "/internal/contact",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    env,
  );
}
describe("contact idempotency with migrated SQLite", () => {
  it("preserves old rows and inserts once for concurrent retries and a lost response", async () => {
    const responses = await Promise.all(
      Array.from({ length: 5 }, () => send()),
    );
    expect(responses.map((r) => r.status)).toEqual([201, 201, 201, 201, 201]);
    expect((await send()).status).toBe(201);
    expect(
      db.prepare("SELECT COUNT(*) AS count FROM contacts").get()?.count,
    ).toBe(2);
    expect(
      db.prepare("SELECT submission_id FROM contacts WHERE name='Legacy'").get()
        ?.submission_id,
    ).toBeNull();
  });
  it("returns the submission ID as the receipt ID, including on retries", async () => {
    const first = await send();
    expect(await first.json()).toMatchObject({
      receiptId: input.submissionId,
    });
    const retry = await send();
    expect(await retry.json()).toMatchObject({
      receiptId: input.submissionId,
    });
  });
  it("rejects different contents without overwriting or leaking stored personal data", async () => {
    await send();
    const response = await send({ ...input, email: "other@example.com" });
    expect(response.status).toBe(409);
    expect(await response.text()).not.toContain(input.email);
    expect(
      db
        .prepare("SELECT email FROM contacts WHERE submission_id=?")
        .get(input.submissionId)?.email,
    ).toBe(input.email);
  });
  it("validates internal requests and rejects a missing ID", async () => {
    expect((await send({ ...input, submissionId: undefined })).status).toBe(
      400,
    );
    expect((await send({ ...input, submissionId: "invalid" })).status).toBe(
      400,
    );
  });
  it("fails closed on unavailable storage", async () => {
    db.exec("DROP TABLE contacts");
    expect((await send()).status).toBe(503);
  });
});
