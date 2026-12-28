// Zenn同期データ（src/data/zenn.json）の鮮度判定。
// 同期は手動のため、古いまま気づかない状態をCIで検知する。
// 14日超で警告（::warning::）、45日超・日時不正で失敗（exit 1）とする。
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const WARN_AFTER_DAYS = 14;
export const FAIL_AFTER_DAYS = 45;
const DAY_MS = 24 * 60 * 60 * 1000;

/** syncedAtと現在時刻から {status: "fresh"|"stale"|"expired"|"invalid", ageDays} を返す。 */
export function zennFreshness(syncedAt, now = new Date()) {
  const synced = new Date(syncedAt);
  if (!syncedAt || !Number.isFinite(synced.getTime()))
    return { status: "invalid", ageDays: null };
  const ageDays = Math.floor((now.getTime() - synced.getTime()) / DAY_MS);
  if (ageDays > FAIL_AFTER_DAYS) return { status: "expired", ageDays };
  if (ageDays > WARN_AFTER_DAYS) return { status: "stale", ageDays };
  return { status: "fresh", ageDays };
}

async function main() {
  const file = new URL("../src/data/zenn.json", import.meta.url);
  const data = JSON.parse(await readFile(file, "utf8"));
  const { status, ageDays } = zennFreshness(data.syncedAt);
  const syncHint =
    `ZENN_USERNAME=${data.username ?? "本人のユーザー名"} ` +
    "pnpm --dir portfolio-fe sync:zenn を実行し、" +
    "src/data/zenn.json の変更をコミットしてください。";
  if (status === "fresh") {
    console.log(`Zenn同期データは${ageDays}日前のものです（鮮度OK）。`);
    return;
  }
  if (status === "stale") {
    // GitHub Actionsでは警告アノテーションとして表示され、ジョブは成功する。
    console.warn(
      `::warning title=Zenn同期データが古くなっています::最終同期から${ageDays}日経過しています。${syncHint}`,
    );
    return;
  }
  console.error(
    status === "invalid"
      ? `::error title=Zenn同期日時が不正です::syncedAt=${data.syncedAt}。${syncHint}`
      : `::error title=Zenn同期データが古すぎます::最終同期から${ageDays}日経過しています。${syncHint}`,
  );
  process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
