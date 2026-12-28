// 問い合わせ送信。MSW有効時はモック宛て、それ以外は本番APIへPOSTする。
// 成功とみなすのは201かつmessage付き応答のみで、それ以外は受付状況不明として扱う。
import * as v from "valibot";
import { env } from "void/env";
import { mockEnabled, prepareMocks } from "./content-api";
import { contactSchema } from "./schema";
export const uncertainReceipt =
  "受付状況を確認できませんでした。送信が完了している可能性があります。時間をおいてご確認ください。";
export async function sendContact(input: v.InferInput<typeof contactSchema>) {
  const values = v.parse(contactSchema, input);
  await prepareMocks();
  const url = mockEnabled
    ? new URL("/__mock/contact", window.location.origin).href
    : env.VITE_API_BASE_URL
      ? new URL("/api/contact", env.VITE_API_BASE_URL).href
      : null;
  if (!url) throw new Error("お問い合わせフォームは準備中です。");
  // 通信失敗・タイムアウト時は「届いたかどうか分からない」ため、安易な再送を
  // 促さず uncertainReceipt を返す（submissionIdで二重登録も防ぐ）。
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error(uncertainReceipt);
  }
  const body: unknown = await response.json().catch(() => null);
  const receipt = v.safeParse(
    v.object({
      message: v.string(),
      receiptId: v.optional(v.pipe(v.string(), v.uuid())),
    }),
    body,
  );
  if (response.status === 201 && receipt.success)
    // 受付番号はAPIが返すreceiptId（=submissionId）。返さない旧APIでも
    // 保存済みのsubmissionIdがそのまま受付番号になるため、そちらを表示する。
    return { receiptId: receipt.output.receiptId ?? values.submissionId };
  if (response.ok) throw new Error(uncertainReceipt);
  const result = v.safeParse(v.object({ error: v.string() }), body);
  throw new Error(
    result.success
      ? result.output.error
      : "送信できませんでした。時間をおいてお試しください。",
  );
}
