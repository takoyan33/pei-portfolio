import { defineHead } from "void";
import { pageHead } from "../src/lib/page-head";

export const head = defineHead(() =>
  pageHead({
    title: "お問い合わせ",
    description: "制作物へのご質問やご相談はこちらからお送りください。",
    path: "/contact/",
  }),
);
