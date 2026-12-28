// 公開API取得とMSWモックの切り替えを集約するモジュール。
// 各画面はここ経由で取得し、モックかどうかを意識しない。
import * as v from "valibot";
import { env } from "void/env";
import { detailSchema, listSchema } from "./content";
// MSWは開発時かつ明示的に有効化した場合のみ。本番ビルドに混入させない。
export const mockEnabled =
  import.meta.env.DEV && import.meta.env.VITE_ENABLE_MSW === "true";
let started: Promise<unknown> | undefined;
export async function prepareMocks() {
  if (mockEnabled)
    // 同時呼び出しでもworker起動は1回だけ。失敗時はリセットして再試行可能にする。
    started ??= import("../mocks/browser")
      .then(({ worker }) =>
        worker.start({ onUnhandledRequest: "bypass", quiet: true }),
      )
      .catch((error) => {
        started = undefined;
        throw error;
      });
  await started;
}
export async function getJson(path: string, signal: AbortSignal) {
  await prepareMocks();
  const base = mockEnabled ? window.location.origin : env.VITE_API_BASE_URL;
  if (!base) throw new Error("APIの接続先が設定されていません。");
  const response = await fetch(new URL(path, base), {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  });
  if (response.status === 404) throw new Error("制作実績が見つかりません。");
  if (!response.ok)
    throw new Error("取得できませんでした。時間をおいて再試行してください。");
  return response.json() as Promise<unknown>;
}
export async function getPortfolios(order: string, signal: AbortSignal) {
  return v.parse(
    listSchema,
    await getJson(`/api/v1/portfolios?order=${order}`, signal),
  );
}
export async function getPortfolio(id: string, signal: AbortSignal) {
  return v.parse(
    detailSchema,
    await getJson(`/api/v1/portfolios/${encodeURIComponent(id)}`, signal),
  );
}
