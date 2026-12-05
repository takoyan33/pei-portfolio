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
