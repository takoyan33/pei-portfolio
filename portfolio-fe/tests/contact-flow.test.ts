import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { safeParse } from "valibot";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";

vi.hoisted(() => {
  process.env.VITE_ENABLE_MSW = "true";
});

vi.mock("void/env", () => ({
  env: {
    VITE_ENABLE_MSW: "true",
    VITE_API_BASE_URL: "https://real-api.example",
  },
}));
vi.mock("../src/mocks/browser", () => ({
  worker: { start: vi.fn().mockResolvedValue(undefined) },
}));

import { sendContact, uncertainReceipt } from "../src/lib/contact-api";
import { licensesSchema, timelinesSchema } from "../src/lib/profile";
import { contactInputSchema, contactSchema } from "../src/lib/schema";

const server = setupServer();
const valid = {
  submissionId: "12345678-1234-4123-8123-123456789012",
  name: " テスト ",
  email: "test@example.com",
  message: "架空のお問い合わせテストです。",
};
beforeAll(() => {
  vi.stubGlobal("window", { location: { origin: "http://localhost:5173" } });
  server.listen({ onUnhandledRequest: "error" });
});
afterEach(() => server.resetHandlers());
afterAll(() => {
  server.close();
  vi.unstubAllGlobals();
});
describe("confirmation and safe mock submission", () => {
  it("allows confirmation without a token but never sending without it", async () => {
    expect(safeParse(contactInputSchema, valid).success).toBe(true);
    expect(safeParse(contactSchema, valid).success).toBe(false);
    await expect(
      sendContact({ ...valid, turnstileToken: "" }),
    ).rejects.toThrow();
  });
  it.each([
    { name: " " },
    { name: "x".repeat(81) },
    { email: "invalid" },
    { message: "x".repeat(9) },
    { message: "x".repeat(5001) },
  ])("rejects invalid input %j", (change) => {
    expect(safeParse(contactInputSchema, { ...valid, ...change }).success).toBe(
      false,
    );
  });
  it("sends only to the same-origin mock endpoint", async () => {
    let received: unknown;
    server.use(
      http.post("http://localhost:5173/__mock/contact", async ({ request }) => {
        received = await request.json();
        return HttpResponse.json({ message: "モック" }, { status: 201 });
      }),
    );
    await expect(
      sendContact({ ...valid, turnstileToken: "mock-token" }),
    ).resolves.toEqual({ receiptId: valid.submissionId });
    expect(received).toEqual({
      ...valid,
      name: "テスト",
      turnstileToken: "mock-token",
    });
  });
  it("returns the receipt ID from the API response", async () => {
    server.use(
      http.post("*/__mock/contact", () =>
        HttpResponse.json(
          { message: "受付済み", receiptId: valid.submissionId },
          { status: 201 },
        ),
      ),
    );
    await expect(
      sendContact({ ...valid, turnstileToken: "token" }),
    ).resolves.toEqual({ receiptId: valid.submissionId });
  });
  it("preserves service error wording", async () => {
    server.use(
      http.post("*/__mock/contact", () =>
        HttpResponse.json({ error: "再認証してください" }, { status: 400 }),
      ),
    );
    await expect(
      sendContact({ ...valid, turnstileToken: "token" }),
    ).rejects.toThrow("再認証してください");
  });
  it("does not display arbitrary error objects", async () => {
    server.use(
      http.post("*/__mock/contact", () =>
        HttpResponse.json({ error: { private: "detail" } }, { status: 503 }),
      ),
    );
    await expect(
      sendContact({ ...valid, turnstileToken: "token" }),
    ).rejects.toThrow("送信できませんでした");
  });
  it("does not claim success on a malformed 201", async () => {
    server.use(
      http.post("*/__mock/contact", () =>
        HttpResponse.json({}, { status: 201 }),
      ),
    );
    await expect(
      sendContact({ ...valid, turnstileToken: "token" }),
    ).rejects.toThrow(uncertainReceipt);
  });
  it("does not retry network failures automatically", async () => {
    let count = 0;
    server.use(
      http.post("*/__mock/contact", () => {
        count++;
        return HttpResponse.error();
      }),
    );
    await expect(
      sendContact({ ...valid, turnstileToken: "token" }),
    ).rejects.toThrow(uncertainReceipt);
    expect(count).toBe(1);
  });
});
describe("profile response validation", () => {
  const item = {
    id: "a",
    startDate: "2026-11",
    title: "活動",
    description: "紹介",
  };
  it("accepts empty and populated responses", () => {
    expect(safeParse(timelinesSchema, { items: [] }).success).toBe(true);
    expect(safeParse(timelinesSchema, { items: [item] }).success).toBe(true);
  });
  it("rejects invalid months, inverted periods and duplicate IDs", () => {
    for (const items of [
      [{ ...item, startDate: "2026-13" }],
      [{ ...item, endDate: "2020-01" }],
      [item, item],
    ])
      expect(safeParse(timelinesSchema, { items }).success).toBe(false);
  });
  it("validates license data", () => {
    expect(
      safeParse(licensesSchema, {
        items: [{ id: "a", acquiredAt: "2026-10", name: "資格" }],
      }).success,
    ).toBe(true);
    expect(
      safeParse(licensesSchema, {
        items: [{ id: "a", acquiredAt: "unknown", name: "資格" }],
      }).success,
    ).toBe(false);
  });
});
