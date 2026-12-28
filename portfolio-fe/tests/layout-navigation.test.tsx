import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SiteNavigation from "../src/components/SiteNavigation";

describe("共通ヘッダーのSPメニュー", () => {
  it("初期状態では閉じたメニューボタンと共通リンクを出力する", () => {
    const html = renderToStaticMarkup(<SiteNavigation />);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="navigation"');
    expect(html).toContain('aria-label="メニューを開く"');
    expect(html).not.toContain(">メニュー</button>");
    expect(html).toContain('id="navigation"');
    expect(html).toContain('href="/about/"');
    expect(html).toContain('href="/portfolio/"');
    expect(html).toContain('href="/blog/"');
    expect(html).toContain('href="/contact/"');
  });
});
