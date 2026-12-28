import { describe, expect, it } from "vitest";
import config from "../void.config";

// void.config.ts の routing 設定が、セキュリティヘッダー・キャッシュ・
// https化・末尾スラッシュの前提を崩していないことを固定する。
// 実際の応答ヘッダーはビルド後のWorkerで確認する（docs/operations/cloudflare.md）。
describe("FEのrouting設定", () => {
  const routing = config.routing;
  const headers = routing?.headers ?? {};
  const all = headers["/*"] ?? [];

  it("httpからhttpsへのリダイレクトと末尾スラッシュ正規化を有効にする", () => {
    expect(routing?.alwaysUseHttps).toBe(true);
    expect(routing?.trailingSlash).toBe(true);
  });

  it("全パスにセキュリティヘッダーを付ける", () => {
    const joined = all.join("\n");
    expect(joined).toContain("Content-Security-Policy:");
    expect(joined).toContain("frame-ancestors 'none'");
    expect(joined).toContain("object-src 'none'");
    // Turnstileのスクリプトとiframe、公開APIへの接続だけを許可する。
    expect(joined).toContain(
      "script-src 'self' https://challenges.cloudflare.com",
    );
    expect(joined).toContain("frame-src https://challenges.cloudflare.com");
    // Noto Sans JP（Google Fonts）のCSSとフォント本体を許可する。
    expect(joined).toContain(
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    );
    expect(joined).toContain("font-src 'self' data: https://fonts.gstatic.com");
    expect(joined).toContain(
      "connect-src 'self' https://api-pei-portflolio.harrier2070.workers.dev",
    );
    expect(joined).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(joined).toContain("X-Content-Type-Options: nosniff");
    expect(joined).toContain("Referrer-Policy:");
    expect(joined).toContain("X-Frame-Options: DENY");
    expect(joined).toContain("Strict-Transport-Security: max-age=31536000");
  });

  it("HTMLは再検証、ハッシュ付きアセットは不変、画像は長期キャッシュにする", () => {
    expect(all).toContain("Cache-Control: public, max-age=0, must-revalidate");
    expect(headers["/assets/*.js"]).toEqual([
      "Cache-Control: public, max-age=31536000, immutable",
    ]);
    expect(headers["/assets/*.css"]).toEqual([
      "Cache-Control: public, max-age=31536000, immutable",
    ]);
    expect(headers["/images/*"]?.[0]).toContain("max-age=604800");
    expect(headers["/mockServiceWorker.js"]).toEqual([
      "Cache-Control: no-cache",
    ]);
  });
});
