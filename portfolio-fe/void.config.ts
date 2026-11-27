import { defineConfig } from "void/config";
export default defineConfig({
  output: "static",
  cloudflare: {
    name: "pei-portflolio",
    account_id: "51fd0c04bc62e5d662c0cf553982ca55",
  },
  head: {
    title: "Pei — Portfolio",
    titleTemplate: "%s | Pei",
    htmlAttrs: { lang: "ja" },
    meta: [
      {
        name: "description",
        content:
          "Peiのポートフォリオ。作品と、実装の背景にある設計判断をまとめています。",
      },
    ],
  },
});
