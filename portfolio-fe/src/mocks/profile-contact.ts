import { delay, HttpResponse, http } from "msw";
import { safeParse } from "valibot";
import { contactSchema } from "../lib/schema";

const scenario = () =>
  typeof window === "undefined"
    ? null
    : new URLSearchParams(window.location.search).get("mock");
export const profileContactHandlers = [
  ...["histories", "job", "licenses"].map((resource) =>
    http.get(`*/api/${resource}`, async () => {
      const mode = scenario();
      await delay(mode === "slow" ? 3000 : 300);
      if (mode === "error" || (mode === "partial" && resource === "licenses"))
        return HttpResponse.json(
          { error: { code: "UNAVAILABLE", message: "サンプルエラー" } },
          { status: 503 },
        );
      if (mode === "empty") return HttpResponse.json({ items: [] });
      return HttpResponse.json({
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
                    resource === "job"
                      ? "サンプルの職歴"
                      : "サンプルの活動記録",
                  description:
                    "表示確認用の架空データです。本人の経歴・勤務先ではありません。\n本文は改行を含むテキストで表示します。",
                },
              ],
      });
    }),
  ),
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
    if (mode === "invalid" || !safeParse(contactSchema, input).success)
      return HttpResponse.json(
        { error: "入力内容または認証を確認してください。" },
        { status: 400 },
      );
    return HttpResponse.json(
      { message: "モック送信・保存されません。" },
      { status: 201 },
    );
  }),
];
