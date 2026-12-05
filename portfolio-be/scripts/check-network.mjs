import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (name) =>
  JSON.parse(
    readFileSync(
      new URL(
        `../.cloudflare/output/v1/workers/${name}/worker.config.json`,
        import.meta.url,
      ),
      "utf8",
    ),
  );
const gateway = read("default");
const internal = read("pei-portfolio-internal");
assert.equal(internal.workersDev, false);
assert.equal(internal.previewUrls, false);
assert.equal(
  (internal.triggers ?? []).length,
  0,
  "Internal Worker must have no public/event triggers",
);
assert.equal(
  Object.values(gateway.env).some((binding) => binding.type === "d1"),
  false,
);
assert.equal(gateway.env.INTERNAL.worker, internal.name);
assert.equal(internal.env.DB.type, "d1");
assert.equal(internal.env.TURNSTILE_SECRET_KEY, undefined);
console.log("Network build check passed: private Worker, gateway without D1.");
