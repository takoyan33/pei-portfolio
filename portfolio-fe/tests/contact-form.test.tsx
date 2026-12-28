import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("void/env", () => ({
  env: {
    VITE_ENABLE_MSW: "false",
    VITE_API_BASE_URL: "https://api.example",
    VITE_TURNSTILE_SITE_KEY: "test-site-key",
  },
}));

import ContactForm from "../src/components/ContactForm";

describe("お問い合わせフォームの入力画面", () => {
  it("各欄に文字数カウンタと本文の不足文字数を表示する", () => {
    const html = renderToStaticMarkup(<ContactForm />);
    expect(html).toContain("0 / 80文字");
    expect(html).toContain("0 / 254文字");
    expect(html).toContain("0 / 5,000文字");
    expect(html).toContain("あと10文字以上入力してください");
    expect(html).toContain('aria-describedby="message-count message-error"');
  });
});
