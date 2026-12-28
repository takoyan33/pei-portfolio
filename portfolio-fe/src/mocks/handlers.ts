// MSWハンドラ（制作実績・Zenn記事）。APIなしで表示確認するためのサンプル応答で、
// URLの ?mock=error / empty でエラー・空状態も再現できる。delayはローディング確認用。
import { delay, HttpResponse, http } from "msw";
import type { PortfolioDetail } from "../lib/content";
import { profileContactHandlers } from "./profile-contact";
export const examples: PortfolioDetail[] = [
  {
    id: "sample-portfolio",
    title: "サンプル：Pei ポートフォリオ",
    date: "2026-11-28",
    summary:
      "静的な画面とAPIを組み合わせたサイト。MSWによる表示確認用データです。",
    tags: ["Void", "React", "Hono"],
    responsibilities: ["設計", "実装"],
    content: {
      format: "markdown",
      body: "## つくったもの\n白背景のポートフォリオ。これは表示確認用のサンプルです。\n\n## 自由な構成で書けます\n- 見出し・箇条書き\n- コード・画像\n\n```ts\nconst message = 'Hello, portfolio';\n```\n\n[GitHub](https://github.com/takoyan33/pei-portfolio)",
    },
  },
  {
    id: "sample-text",
    title: "サンプル：テキスト形式の制作記録",
    date: "2026-10-01",
    summary:
      "決まったテンプレートを使わず、制作の背景を自由に記述する例。実在の制作実績ではありません。",
    tags: ["テキスト"],
    responsibilities: [],
    content: {
      format: "text",
      body: "これは表示確認用データです。\n\n見出しや章立てに縛られず、自由に記録できます。",
    },
  },
];
// 表示シナリオはURLクエリで切り替える（例: ?mock=error）。
function scenario() {
  return typeof window === "undefined"
    ? null
    : new URLSearchParams(window.location.search).get("mock");
}
export const handlers = [
  ...profileContactHandlers,
  http.get("*/api/v1/portfolios", async ({ request }) => {
    await delay(350);
    if (scenario() === "error")
      return HttpResponse.json(
        { error: { message: "サンプルエラー" } },
        { status: 503 },
      );
    const order = new URL(request.url).searchParams.get("order") ?? "new";
    if (!["new", "old"].includes(order))
      return new HttpResponse(null, { status: 400 });
    const data =
      scenario() === "empty"
        ? []
        : [...examples].sort((a, b) =>
            order === "old"
              ? a.date.localeCompare(b.date)
              : b.date.localeCompare(a.date),
          );
    return HttpResponse.json({
      items: data.map(({ content: _content, ...item }) => item),
      total: data.length,
    });
  }),
  http.get("*/api/v1/portfolios/:id", async ({ params }) => {
    await delay(200);
    const item = examples.find((item) => item.id === params.id);
    return item
      ? HttpResponse.json(item)
      : new HttpResponse(null, { status: 404 });
  }),
  http.get("*/__mock/zenn", async () => {
    await delay(350);
    if (scenario() === "error") return new HttpResponse(null, { status: 503 });
    return HttpResponse.json({
      username: null,
      syncedAt: "2026-11-28T00:00:00Z",
      items:
        scenario() === "empty"
          ? []
          : Array.from({ length: 12 }, (_, i) => ({
              id: `sample-${i}`,
              emoji: ["⚡", "🛠️", "📚"][i % 3],
              likes: i * 3,
              title: `サンプル ${i + 1}：設計と実装のノート`,
              url: "https://zenn.dev/zenn/articles/zenn-feed-rss",
              publishedAt: `2026-11-${String(28 - i).padStart(2, "0")}T00:00:00Z`,
            })),
    });
  }),
];
