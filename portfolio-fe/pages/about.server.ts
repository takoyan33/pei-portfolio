import { defineHead } from "void";
import { pageHead } from "../src/lib/page-head";

export const head = defineHead(() =>
  pageHead({
    title: "プロフィール",
    description:
      "阿部 舜平のプロフィール。経歴と職歴、資格、SNSリンクをまとめています。",
    path: "/about/",
  }),
);
