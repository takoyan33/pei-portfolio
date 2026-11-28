import { defineEnv, string, url } from "void/env";
export default defineEnv({
  VITE_ENABLE_MSW: string().optional(),
  VITE_API_BASE_URL: url().optional(),
  VITE_TURNSTILE_SITE_KEY: string().optional(),
  VITE_GITHUB_URL: string().optional(),
});
