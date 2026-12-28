import { defineHead } from "void";
import { pageHead } from "../../src/lib/page-head";

export const head = defineHead(() =>
  pageHead({
    title: "問い合わせフォームの入力をどう守るか",
    description: "入力検証、Turnstile、保存エラーの扱いについて。",
    path: "/articles/contact-security/",
    type: "article",
  }),
);
