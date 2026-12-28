import { defineHead } from "void";
import { pageHead } from "../../src/lib/page-head";

export const head = defineHead(() =>
  pageHead({
    title: "実装のノート",
    description:
      "技術を選んだ理由と、つくりながら考えたこと。設計の記録をまとめています。",
    path: "/articles/",
  }),
);
