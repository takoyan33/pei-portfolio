import { bindings, defineConfig, triggers } from "cf/config";
export default defineConfig(({ mode }) => ({
  worker: {
    name: "api-pei-portflolio",
    entrypoint: "./src/index.ts",
    compatibilityDate: "2026-11-26",
    workersDev: true,
    triggers: [triggers.scheduled({ schedule: "0 0 * * *" })],
    previewUrls: false,
    observability: {
      enabled: true,
      headSamplingRate: 0.1,
      redactQueryString: true,
      logs: { enabled: true, invocationLogs: false },
    },
    env: {
      INTERNAL: bindings.worker({ worker: "pei-portfolio-internal" }),
      CONTACT_ENABLED: bindings.text("true"),
      ADMIN_API_ENABLED: bindings.text(
        mode === "development" ? "true" : "false",
      ),
      FE_ORIGIN: bindings.text(
        mode === "development"
          ? "http://localhost:5173"
          : "https://pei-portflolio.harrier2070.workers.dev",
      ),
      TURNSTILE_SECRET_KEY: bindings.secret(),
    },
  },
}));
