// ビルド時に公開APIを取得し、virtual:public-content / virtual:work-content として
// 静的コンテンツに焼き込むViteプラグイン。取得に失敗した場合は保存済みスナップショット
// （src/data/*.json）にフォールバックし、API障害でビルドが落ちないようにする。
import { readFile } from "node:fs/promises";
import * as v from "valibot";
import type { Plugin } from "vite";
import { detailSchema, listSchema } from "../src/lib/content.ts";

const moduleId = "virtual:work-content";
const resolvedId = `\0${moduleId}`;
const publicModuleId = "virtual:public-content";
const publicResources = [
  "profiles",
  "skills",
  "histories",
  "jobs",
  "licenses",
  "portfolios",
] as const;
const publicApi =
  process.env.VITE_API_BASE_URL ??
  "https://api-pei-portflolio.harrier2070.workers.dev";

export function workContentPlugin(): Plugin {
  let content: Record<string, v.InferOutput<typeof detailSchema>>;
  let publicContent: unknown;
  let command: "build" | "serve";
  return {
    name: "portfolio-static-content",
    configResolved(config) {
      command = config.command;
    },
    async buildStart() {
      publicContent = JSON.parse(
        await readFile(
          new URL("../src/data/public-content.json", import.meta.url),
          "utf8",
        ),
      );
      const snapshot = JSON.parse(
        await readFile(
          new URL("../src/data/work-content.json", import.meta.url),
          "utf8",
        ),
      );
      content = v.parse(v.record(v.string(), detailSchema), snapshot);
      // 開発サーバー（serve）ではAPIを叩かず、スナップショットのまま表示する。
      // 最新データの反映には再ビルドが必要。
      if (command !== "build") return;
      try {
        const signal = AbortSignal.timeout(15000);
        const results = await Promise.all(
          publicResources.map(async (resource) => {
            const response = await fetch(`${publicApi}/api/v1/${resource}`, {
              signal,
            });
            if (!response.ok)
              throw new Error("公開情報を取得できませんでした。");
            const data = v.parse(
              v.object({ items: v.array(v.unknown()), total: v.number() }),
              await response.json(),
            );
            if (!Array.isArray(data.items))
              throw new Error("公開情報の形式が不正です。");
            return [resource, data] as const;
          }),
        );
        publicContent = Object.fromEntries(results);
      } catch {
        console.info(
          "公開情報を取得できないため、保存済みの公開スナップショットを使用します。",
        );
      }
      // 作品は一覧に加えて詳細本文も取得し、詳細ページを静的生成できるようにする。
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
    // \0 プレフィックスはViteの仮想モジュールの慣習（実ファイルと衝突させない）。
    // loadで取得済みJSONをそのままexportするコードを返す。
    resolveId(id) {
      if (id === moduleId) return resolvedId;
      if (id === publicModuleId) return `\0${publicModuleId}`;
    },
    load(id) {
      if (id === `\0${publicModuleId}`)
        return `export default ${JSON.stringify(publicContent)};`;
      if (id === resolvedId)
        return `export default ${JSON.stringify(content)};`;
    },
  };
}
