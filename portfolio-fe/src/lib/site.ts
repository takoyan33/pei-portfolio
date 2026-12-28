// サイト共通の名称と外部リンク。GitHub URLは環境変数で差し替え可能（未設定なら非表示）。
import { env } from "void/env";
export const site = {
  name: "阿部 舜平",
  github: env.VITE_GITHUB_URL as string | undefined,
  qiita: "https://qiita.com/shum03232",
  zenn: "https://zenn.dev/643866",
  x: "https://x.com/shu_4s6",
};
