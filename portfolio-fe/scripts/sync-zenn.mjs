import { readFile, writeFile } from "node:fs/promises";
import { parseFeed } from "./zenn-feed.mjs";

const file = new URL("../src/data/zenn.json", import.meta.url);
const username = process.env.ZENN_USERNAME;
if (!username || !/^[a-z0-9_]{1,100}$/i.test(username))
  throw new Error("ZENN_USERNAMEに本人のZennユーザー名を指定してください。");
try {
  const response = await fetch(`https://zenn.dev/${username}/feed?all=1`, {
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Zenn RSS: HTTP ${response.status}`);
  const xml = await response.text();
  const items = parseFeed(xml, username);
  await writeFile(
    file,
    `${JSON.stringify({ username, syncedAt: new Date().toISOString(), items }, null, 2)}\n`,
  );
  console.log(
    `Zenn記事を${items.length}件同期しました。再ビルドすると反映されます。`,
  );
} catch (error) {
  const previous = JSON.parse(await readFile(file, "utf8"));
  if (previous.username === username && previous.syncedAt) {
    console.warn(
      "同期に失敗しました。前回の同期データを維持します。",
      String(error),
    );
  } else throw error;
}
