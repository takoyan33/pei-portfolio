// MSWハンドラ（スキル・プロフィール・経歴/職歴/資格・問い合わせ）。
// ?mock=partial / slow / timeout / network / invalid 等で異常系も再現できる。
import { delay, HttpResponse, http } from "msw";
import { safeParse } from "valibot";
import { contactSchema } from "../lib/schema";

const scenario = () =>
  typeof window === "undefined"
    ? null
    : new URLSearchParams(window.location.search).get("mock");
export const profileContactHandlers = [
  http.get("*/api/v1/skills", async () => {
    await delay(300);
    const mode = scenario();
    if (mode === "error" || mode === "partial")
      return HttpResponse.json(
        { error: { code: "UNAVAILABLE" } },
        { status: 503 },
      );
    const items =
      mode === "empty"
        ? []
        : [
            ["front", "HTML", "front/html5.svg"],
            ["back", "Hono", "back/hono.svg"],
            ["infra", "Cloudflare", "infra/cloudflare.svg"],
            ["other", "Figma", "other/figma.svg"],
          ].map(([category, name, icon]) => ({
            id: `sample-${category}`,
            category,
            name: `サンプル：${name}`,
            icon,
            rating: 2,
            description: "経験年数：1年\n表示確認用の架空の説明です。",
            workExperience: category === "front" || category === "other",
            personalExperience: true,
            sortOrder: 1,
          }));
    return HttpResponse.json({ items, total: items.length });
  }),
  http.get("*/api/v1/profiles", async () => {
    const mode = scenario();
    await delay(mode === "slow" ? 3000 : 300);
    if (mode === "error")
      return HttpResponse.json(
        { error: { code: "UNAVAILABLE" } },
        { status: 503 },
      );
    const items =
      mode === "empty"
        ? []
        : [
            {
              id: "sample-profile",
              content:
                "サンプルのプロフィールです。実際の本人情報ではありません。\n\nD1 APIの表示確認に使用します。",
              hobbies: ["読書"],
              favoriteFoods: ["ラーメン"],
              published: true,
            },
          ];
    return HttpResponse.json({ items, total: items.length });
  }),
  ...[
    ["front_skills", "front", "HTML", "front/html5.svg"],
    ["back_skills", "back", "Hono", "back/hono.svg"],
    ["infra_skills", "infra", "Cloudflare", "infra/cloudflare.svg"],
    ["other_skills", "other", "Figma", "other/figma.svg"],
  ].map(([resource, category, name, icon]) =>
    http.get(`*/api/v1/${resource}`, async () => {
      const mode = scenario();
      await delay(mode === "slow" ? 3000 : 300);
      if (mode === "error" || (mode === "partial" && category === "infra"))
        return HttpResponse.json(
          { error: { code: "UNAVAILABLE" } },
          { status: 503 },
        );
      const items =
        mode === "empty"
          ? []
          : [
              {
                id: `sample-${category}`,
                category,
                name: `サンプル：${name}`,
                icon,
                rating: 2,
                description: "経験年数：1年\n表示確認用の架空の説明です。",
                workExperience: category === "front" || category === "other",
                personalExperience: true,
                sortOrder: 1,
                published: true,
              },
            ];
      return HttpResponse.json({ items, total: items.length });
    }),
  ),
  ...["histories", "jobs", "licenses"].map((resource) =>
    http.get(`*/api/v1/${resource}`, async () => {
      const mode = scenario();
      await delay(mode === "slow" ? 3000 : 300);
      if (mode === "error" || (mode === "partial" && resource === "licenses"))
        return HttpResponse.json(
          { error: { code: "UNAVAILABLE", message: "サンプルエラー" } },
          { status: 503 },
        );
      if (mode === "empty") return HttpResponse.json({ items: [], total: 0 });
      return HttpResponse.json({
        total: 1,
        items:
          resource === "licenses"
            ? [
                {
                  id: "sample-license",
                  acquiredAt: "2026-10",
                  name: "サンプル資格（実際の取得資格ではありません）",
                },
              ]
            : [
                {
                  id: `sample-${resource}`,
                  startDate: "2026-11",
                  title:
                    resource === "jobs"
                      ? "サンプルの職歴"
                      : "サンプルの活動記録",
                  description:
                    "表示確認用の架空データです。本人の経歴・勤務先ではありません。\n本文は改行を含むテキストで表示します。",
                },
              ],
      });
    }),
  ),
  // 問い合わせのモック送信。実際には保存せず、検証エラーやタイムアウトも再現する。
  http.post("*/__mock/contact", async ({ request }) => {
    const mode = scenario();
    await delay(mode === "timeout" ? 16000 : 500);
    if (mode === "network") return HttpResponse.error();
    if (mode === "error")
      return HttpResponse.json(
        { error: "一時的に受け付けられません。再認証してお試しください。" },
        { status: 503 },
      );
    const input = await request.json().catch(() => null);
    const parsed = safeParse(contactSchema, input);
    if (mode === "invalid" || !parsed.success)
      return HttpResponse.json(
        { error: "入力内容または認証を確認してください。" },
        { status: 400 },
      );
    return HttpResponse.json(
      {
        message: "モック送信・保存されません。",
        receiptId: parsed.output.submissionId,
      },
      { status: 201 },
    );
  }),
];
