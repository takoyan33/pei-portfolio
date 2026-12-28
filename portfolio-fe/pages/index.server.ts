import { defineHead } from "void";
import { pageHead } from "../src/lib/page-head";

export const head = defineHead(() =>
  pageHead({
    title: "ポートフォリオ",
    description:
      "阿部 舜平のポートフォリオ。制作実績と、実装の背景にある設計判断、技術記事、スキルをまとめています。",
    path: "/",
  }),
);
