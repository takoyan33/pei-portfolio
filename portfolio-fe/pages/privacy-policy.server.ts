import { defineHead } from "void";
import { pageHead } from "../src/lib/page-head";

export const head = defineHead(() =>
  pageHead({
    title: "プライバシーポリシー",
    description:
      "このサイトで取得する情報と利用目的、保存期間、外部サービスの取り扱いについて。",
    path: "/privacy-policy/",
  }),
);
