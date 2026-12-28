import { defineHead } from "void";
import { pageHead } from "../../../src/lib/page-head";

export const head = defineHead(() =>
  pageHead({
    title: "制作実績詳細",
    description: "制作実績の詳細ページです。",
    // ?id= で内容が変わるため、正規URLのある静的ページ側へ検索掲載を寄せる
    noindex: true,
  }),
);
