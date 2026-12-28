import { defineHead } from "void";
import { pageHead } from "../../src/lib/page-head";

export const head = defineHead(() =>
  pageHead({
    title: "静的サイトとAPIを分ける理由",
    description: "閲覧と書き込みの責務を分けたポートフォリオの設計メモ。",
    path: "/articles/static-and-api/",
    type: "article",
  }),
);
