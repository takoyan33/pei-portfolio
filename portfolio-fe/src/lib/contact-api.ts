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
  if (
    response.status === 201 &&
    v.safeParse(v.object({ message: v.string() }), body).success
  )
    return;
  if (response.ok) throw new Error(uncertainReceipt);
  const result = v.safeParse(v.object({ error: v.string() }), body);
  throw new Error(
    result.success
      ? result.output.error
      : "送信できませんでした。時間をおいてお試しください。",
  );
}
