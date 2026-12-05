import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";
export default defineConfig(({ command }) => ({
  plugins: [
    cloudflare({
      auxiliaryWorkers: [
        {
          config: {
            name: "pei-portfolio-internal",
            entrypoint: "./src/internal.ts",
            compatibilityDate: "2026-11-26",
            workersDev: false,
            previewUrls: false,
            observability: { enabled: false },
            env: {
              DB: {
                type: "d1",
                name: "portfolio-contacts",
                id:
                  process.env.D1_DATABASE_ID ||
                  (command === "serve"
                    ? "1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001"
                    : "46929903-d2a9-46a1-bc97-314e00bc9db9"),
              },
            },
          },
        },
      ],
    }),
  ],
}));
