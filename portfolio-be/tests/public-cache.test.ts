import { describe, expect, it } from "vitest";
import { app, type Bindings, PUBLIC_CACHE_CONTROL } from "../src/index";

// 内部Workerは一律 no-store で返す前提で、公開境界のGatewayが
// 公開GETの成功応答だけキャッシュ許可へ上書きすることを確認する。
function envWithInternal(status: number): Bindings {
  return {
    INTERNAL: {
      fetch: async () =>
        new Response(JSON.stringify({ items: [], total: 0 }), {
          status,
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
          },
        }),
    } as unknown as Fetcher,
    FE_ORIGIN: "https://portfolio.example",
    TURNSTILE_SECRET_KEY: "",
  };
}

describe("公開APIのキャッシュ", () => {
  it("公開GETの成功応答だけ短時間キャッシュを許可する", async () => {
    for (const path of [
      "/api/portfolios",
      "/api/histories",
      "/api/v1/portfolios",
      "/api/v1/skills",
      "/api/v1/profiles/sample",
    ]) {
      const response = await app.request(path, {}, envWithInternal(200));
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe(PUBLIC_CACHE_CONTROL);
    }
  });

  it("公開GETのエラー応答はキャッシュしない", async () => {
    for (const status of [400, 404, 503]) {
      const response = await app.request(
        "/api/v1/portfolios/missing",
        {},
        envWithInternal(status),
      );
      expect(response.status).toBe(status);
      expect(response.headers.get("cache-control")).toBe("no-store");
    }
  });

  it("healthと管理系はキャッシュしない", async () => {
    const health = await app.request("/api/health", {}, envWithInternal(200));
    expect(health.headers.get("cache-control")).toBe("no-store");
    const admin = await app.request(
      "/api/v1/admin/portfolios",
      {},
      envWithInternal(200),
    );
    expect(admin.status).toBe(503);
    expect(admin.headers.get("cache-control")).toBe("no-store");
  });
});
