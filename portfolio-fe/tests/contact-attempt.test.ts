import { describe, expect, it } from "vitest";
import { contactAttempt } from "../src/lib/contact-attempt";

const input = {
  name: "Pei",
  email: "pei@example.com",
  message: "お問い合わせのテストです。",
};
describe("submission identity", () => {
  it("retains the ID on retries and unchanged edits after normalization", () => {
    const first = contactAttempt(null, input);
    expect(contactAttempt(first, input).submissionId).toBe(first.submissionId);
    expect(
      contactAttempt(first, { ...input, name: " Pei " }).submissionId,
    ).toBe(first.submissionId);
  });
  it("creates a new ID for changed content and after a successful submission", () => {
    const first = contactAttempt(null, input);
    expect(
      contactAttempt(first, {
        ...input,
        message: "変更したお問い合わせのテストです。",
      }).submissionId,
    ).not.toBe(first.submissionId);
    expect(contactAttempt(null, input).submissionId).not.toBe(
      first.submissionId,
    );
  });
});
