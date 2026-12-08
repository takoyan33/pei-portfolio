import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("void/env", () => ({
  env: { VITE_API_BASE_URL: "https://api.example", VITE_ENABLE_MSW: "false" },
}));

import BlogBrowser from "../src/components/BlogBrowser";
import initial from "../src/data/zenn.json";

describe("記事一覧の表示", () => {
  it("総件数とおすすめ記事を簡潔に表示し外部リンクの補助文言を画面から隠す", () => {
    const html = renderToStaticMarkup(<BlogBrowser initial={initial} />);
    expect(html).toContain(`全${initial.items.length}件`);
    expect(html).toContain("最終更新日");
    expect(html).toContain("おすすめ記事");
    expect(html).not.toContain("取得済み");
    expect(html).not.toContain("ページ目");
    expect(html).not.toContain("こちらの記事も");
    expect(html).not.toContain("Zennで読む");
    expect(html).toContain('class="blog-source-tag">Zenn</span>');
    expect(html).toContain('<span class="sr-only">別タブで開きます</span>');
  });
  it("トップのコンパクト表示には更新日を重ねて表示しない", () => {
    const html = renderToStaticMarkup(
      <BlogBrowser initial={initial} compact />,
    );
    expect(html).not.toContain("最終更新日");
  });
});
