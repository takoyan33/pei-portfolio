import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  normalizeWorkBody,
  pageNumber,
  safeUrl,
  withoutLeadingTitle,
} from "../src/lib/content";
import { pageHead } from "../src/lib/page-head";
import { handlers } from "../src/mocks/handlers";

vi.mock("void/env", () => ({
  env: { VITE_API_BASE_URL: "https://api.example" },
}));

import { getPortfolio, getPortfolios } from "../src/lib/content-api";

const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
describe("content API with MSW", () => {
  it("sorts summaries and obtains free-form detail", async () => {
    const list = await getPortfolios("old", new AbortController().signal);
    expect(list.items[0].id).toBe("sample-text");
    expect(list.items[0]).not.toHaveProperty("content");
    const detail = await getPortfolio(
      "sample-portfolio",
      new AbortController().signal,
    );
    expect(detail.content.format).toBe("markdown");
  });
  it("handles not found and unavailable responses", async () => {
    await expect(
      getPortfolio("missing", new AbortController().signal),
    ).rejects.toThrow("見つかりません");
    server.use(
      http.get(
        "*/api/v1/portfolios",
        () => new HttpResponse(null, { status: 503 }),
      ),
    );
    await expect(
      getPortfolios("new", new AbortController().signal),
    ).rejects.toThrow("取得できません");
  });
  it("rejects malformed API data", async () => {
    server.use(
      http.get("*/api/v1/portfolios", () =>
        HttpResponse.json({ items: [{ title: "invalid" }], total: 1 }),
      ),
    );
    await expect(
      getPortfolios("new", new AbortController().signal),
    ).rejects.toThrow();
  });
  it("allows an empty response", async () => {
    server.use(
      http.get("*/api/v1/portfolios", () =>
        HttpResponse.json({ items: [], total: 0 }),
      ),
    );
    expect(
      (await getPortfolios("new", new AbortController().signal)).items,
    ).toEqual([]);
  });
  it("aborts pending requests", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(getPortfolios("new", controller.signal)).rejects.toThrow();
  });
});
describe("content boundaries", () => {
  it.each([
    "javascript:alert(1)",
    "data:text/html,test",
    "//evil.example",
    "/\\evil.example",
    "http://example.com",
  ])("blocks unsafe URL %s", (value) => expect(safeUrl(value)).toBe(""));
  it("permits internal paths and HTTPS", () => {
    expect(safeUrl("/portfolio/")).toBe("/portfolio/");
    expect(safeUrl("https://zenn.dev/test")).toBe("https://zenn.dev/test");
  });
  it("normalizes pagination", () => {
    expect(pageNumber("999", 12)).toBe(2);
    expect(pageNumber("-1", 12)).toBe(1);
    expect(pageNumber("2.5", 12)).toBe(1);
    expect(pageNumber("2", 0)).toBe(1);
  });
  it("removes a duplicate leading markdown title", () => {
    expect(withoutLeadingTitle("# タイトル\n\n本文")).toBe("本文");
    expect(withoutLeadingTitle("本文だけ")).toBe("本文だけ");
  });
  it("本文途中のH1と概要の重複段落を取り除き画像は残す", () => {
    const body = [
      "## 使用技術",
      "",
      "HTML",
      "",
      "# 作品タイトル",
      "",
      "## 概要",
      "",
      "要約と重複する概要の段落。",
      "",
      "![画面](/images/a.png)",
      "",
      "## 機能",
      "",
      "- 機能A",
    ].join("\n");
    const normalized = normalizeWorkBody(body);
    expect(normalized).not.toContain("# 作品タイトル");
    expect(normalized).not.toContain("要約と重複する概要の段落。");
    expect(normalized).toContain("![画面](/images/a.png)");
    expect(normalized).toContain("## 機能");
    expect(normalized).toContain("## 使用技術");
  });
  it("コードブロック内の#は見出しとして取り除かない", () => {
    const body = "## 使い方\n\n```sh\n# コメント\n```";
    expect(normalizeWorkBody(body)).toContain("# コメント");
  });
  it("ページ別headにtitle・description・OGP・canonicalを組み立てる", () => {
    const head = pageHead({
      title: "制作実績",
      description: "一覧の説明",
      path: "/portfolio/",
    });
    expect(head.title).toBe("制作実績");
    expect(head.meta).toContainEqual({
      name: "description",
      content: "一覧の説明",
    });
    expect(head.meta).toContainEqual({
      property: "og:title",
      content: "制作実績 | 阿部 舜平",
    });
    expect(head.link).toEqual([
      {
        rel: "canonical",
        href: "https://pei-portflolio.harrier2070.workers.dev/portfolio/",
      },
    ]);
    const notFound = pageHead({
      title: "ページが見つかりません",
      description: "説明",
      noindex: true,
    });
    expect(notFound.meta).toContainEqual({
      name: "robots",
      content: "noindex, follow",
    });
    expect(notFound.link).toEqual([]);
  });
});
