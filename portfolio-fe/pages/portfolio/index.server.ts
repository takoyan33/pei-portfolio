import { defineHead } from "void";
import { pageHead } from "../../src/lib/page-head";

export const head = defineHead(() =>
  pageHead({
    title: "制作実績",
    description:
      "阿部 舜平の制作実績一覧。課題と設計、実装の記録をまとめています。",
    path: "/portfolio/",
  }),
);
