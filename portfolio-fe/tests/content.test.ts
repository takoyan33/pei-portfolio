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
import { pageNumber, safeUrl, withoutLeadingTitle } from "../src/lib/content";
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
});
