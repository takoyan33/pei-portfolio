import { defineHead } from "void";
import { pageHead } from "../src/lib/page-head";

export const head = defineHead(() =>
  pageHead({
    title: "ページが見つかりません",
    description: "お探しのページは見つかりませんでした。",
    noindex: true,
  }),
);
