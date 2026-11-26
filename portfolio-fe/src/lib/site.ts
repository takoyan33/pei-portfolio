import { env } from "void/env";
export const site = {
  name: "Pei",
  github: env.VITE_GITHUB_URL as string | undefined,
};
