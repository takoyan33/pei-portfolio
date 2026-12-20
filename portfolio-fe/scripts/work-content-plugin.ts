import { readFile } from "node:fs/promises";
import * as v from "valibot";
import type { Plugin } from "vite";
import { detailSchema, listSchema } from "../src/lib/content.ts";

const moduleId = "virtual:work-content";
const resolvedId = `\0${moduleId}`;
const publicApi =
  process.env.VITE_API_BASE_URL ??
  "https://api-pei-portflolio.harrier2070.workers.dev";

export function workContentPlugin(): Plugin {
  let content: Record<string, v.InferOutput<typeof detailSchema>>;
  let command: "build" | "serve";
  return {
    name: "portfolio-static-content",
    configResolved(config) {
      command = config.command;
    },
    async buildStart() {
      const snapshot = JSON.parse(
        await readFile(
          new URL("../src/data/work-content.json", import.meta.url),
          "utf8",
        ),
      );
      content = v.parse(v.record(v.string(), detailSchema), snapshot);
      if (command !== "build") return;
      try {
        const signal = AbortSignal.timeout(15000);
        const list = await fetch(`${publicApi}/api/v1/portfolios`, { signal });
        if (!list.ok) throw new Error("作品一覧を取得できませんでした。");
        const { items } = v.parse(listSchema, await list.json());
        const entries = await Promise.all(
          items.map(async ({ id }) => {
            const response = await fetch(
              `${publicApi}/api/v1/portfolios/${encodeURIComponent(id)}`,
              { signal },
            );
            if (!response.ok)
              throw new Error("作品本文を取得できませんでした。");
            return [id, v.parse(detailSchema, await response.json())] as const;
          }),
        );
        if (entries.length) content = Object.fromEntries(entries);
      } catch {
        console.info(
          "作品APIを取得できないため、保存済みの公開スナップショットを使用します。",
        );
      }
    },
    resolveId(id) {
      if (id === moduleId) return resolvedId;
    },
    load(id) {
      if (id === resolvedId)
        return `export default ${JSON.stringify(content)};`;
    },
  };
}
