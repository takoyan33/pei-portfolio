import { safeParse } from "valibot";
import { describe, expect, it } from "vitest";
import { contactSchema } from "../src/lib/schema";

const valid = {
  submissionId: "12345678-1234-4123-8123-123456789012",
  name: " Pei ",
  email: "pei@example.com",
  message: "お問い合わせのテストです。",
  turnstileToken: "token",
};
describe("contact validation", () => {
  it("trims names", () => {
    const result = safeParse(contactSchema, valid);
    if (!result.success) throw new Error("Expected valid input");
    expect(result.output.name).toBe("Pei");
  });
  it.each([
    { name: " " },
    { email: "not-email" },
    { message: "短い" },
    { message: "a".repeat(5001) },
    { turnstileToken: "" },
  ])("rejects invalid input %j", (change) => {
    expect(safeParse(contactSchema, { ...valid, ...change }).success).toBe(
      false,
    );
  });
});
