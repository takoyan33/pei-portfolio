import { env } from "void/env";
export const site = {
  name: "Pei",
  github: env.VITE_GITHUB_URL as string | undefined,
  qiita: "https://qiita.com/harrier2070",
  zenn: "https://zenn.dev/643866",
};
