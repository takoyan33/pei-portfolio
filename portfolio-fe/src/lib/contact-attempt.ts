// 送信試行の識別子管理。同じ入力内容の再送では submissionId を再利用して
// サーバー側で二重登録を防ぎ、内容が変わったときだけ新しいIDを発行する。
import { parse } from "valibot";
import { contactInputSchema } from "./schema";
export type ContactAttempt = { key: string; submissionId: string };
export function contactAttempt(
  previous: ContactAttempt | null,
  input: unknown,
): ContactAttempt {
  const key = JSON.stringify(parse(contactInputSchema, input));
  return previous?.key === key
    ? previous
    : { key, submissionId: crypto.randomUUID() };
}
