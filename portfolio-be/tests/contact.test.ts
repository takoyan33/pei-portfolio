import { afterEach, describe, expect, it, vi } from "vitest";
import { app, type Bindings } from "../src/index";

const origin = "https://portfolio.example";
function setup() {
  const run = vi.fn().mockResolvedValue({ success: true });
  const bind = vi.fn().mockReturnValue({ run });
  const env = {
    FE_ORIGIN: origin,
    TURNSTILE_SECRET_KEY: "test-secret",
    DB: { prepare: vi.fn().mockReturnValue({ bind }) },
  } as unknown as Bindings;
  return { env, run };
}
const valid = {
  name: "Pei",
  email: "pei@example.com",
  message: "お問い合わせのテストです。",
  turnstileToken: "token",
};
function request(body: unknown = valid, source = origin) {
  return new Request("https://api.example/api/contact", {
    method: "POST",
    headers: { Origin: source, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
function verify(body: object) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(body)));
}
afterEach(() => vi.unstubAllGlobals());
describe("contact API", () => {
  it("reports health", async () => {
    const { env } = setup();
    expect((await app.request("/api/health", {}, env)).status).toBe(200);
  });
  it("rejects foreign origins without saving", async () => {
    const { env, run } = setup();
    expect(
      (await app.fetch(request(valid, "https://evil.example"), env)).status,
    ).toBe(403);
    expect(run).not.toHaveBeenCalled();
  });
  it("rejects invalid fields", async () => {
    const { env, run } = setup();
    expect(
      (await app.fetch(request({ ...valid, email: "bad", message: "" }), env))
        .status,
    ).toBe(400);
    expect(run).not.toHaveBeenCalled();
  });
  it("rejects malformed JSON", async () => {
    const { env } = setup();
    const req = new Request("https://api.example/api/contact", {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: "{",
    });
    expect((await app.fetch(req, env)).status).toBe(400);
  });
  it.each([
    { success: false },
    { success: true, hostname: "evil.example", action: "contact" },
    { success: true, hostname: "portfolio.example", action: "other" },
  ])("rejects failed or mismatched verification: %j", async (result) => {
    verify(result);
    const { env, run } = setup();
    expect((await app.fetch(request(), env)).status).toBe(400);
    expect(run).not.toHaveBeenCalled();
  });
  it("saves verified contacts", async () => {
    verify({ success: true, hostname: "portfolio.example", action: "contact" });
    const { env, run } = setup();
    expect((await app.fetch(request(), env)).status).toBe(201);
    expect(run).toHaveBeenCalledOnce();
  });
  it("reports a storage failure", async () => {
    verify({ success: true, hostname: "portfolio.example", action: "contact" });
    const { env, run } = setup();
    run.mockRejectedValue(new Error("DB unavailable"));
    expect((await app.fetch(request(), env)).status).toBe(503);
  });
  it("reports verification network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network")));
    const { env, run } = setup();
    expect((await app.fetch(request(), env)).status).toBe(503);
    expect(run).not.toHaveBeenCalled();
  });
  it("allows preflight from FE", async () => {
    const { env } = setup();
    const res = await app.request(
      "/api/contact",
      {
        method: "OPTIONS",
        headers: { Origin: origin, "Access-Control-Request-Method": "POST" },
      },
      env,
    );
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe(origin);
  });
});
