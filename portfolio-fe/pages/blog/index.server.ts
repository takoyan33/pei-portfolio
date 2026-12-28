import { defineHead } from "void";
import { pageHead } from "../../src/lib/page-head";

export const head = defineHead(() =>
  pageHead({
    title: "記事",
    description:
      "阿部 舜平がZennで公開している技術記事の一覧。日々の学びと実装の記録です。",
    path: "/blog/",
  }),
);
