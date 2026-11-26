import { bindings, defineConfig } from "cf/config";
export default defineConfig(({ mode }) => ({
  worker: {
    name: "api-pei-portflolio",
    entrypoint: "./src/index.ts",
    compatibilityDate: "2026-11-26",
    workersDev: true,
    env: {
      DB: bindings.d1({
        name: "portfolio-contacts",
        id:
          process.env.D1_DATABASE_ID || "1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001",
      }),
      FE_ORIGIN: bindings.text(
        mode === "development"
          ? "http://localhost:5173"
          : "https://pei-portflolio.harrier2070.workers.dev",
      ),
      TURNSTILE_SECRET_KEY: bindings.secret(),
    },
  },
}));
