// ZennのRSSを取得して src/data/zenn.json に保存する同期スクリプト。
// 実行後の再ビルドで記事一覧に反映される（表示側はこのJSONを初期値に使う）。
// 既定では同期失敗時に前回データを維持して正常終了するが、--strict（または
// ZENN_SYNC_STRICT=1）では失敗として異常終了する。CIや定期実行ではstrictを使う。
import { readFile, writeFile } from "node:fs/promises";
import { parseFeed } from "./zenn-feed.mjs";

const file = new URL("../src/data/zenn.json", import.meta.url);
const username = process.env.ZENN_USERNAME;
const strict =
  process.argv.includes("--strict") || process.env.ZENN_SYNC_STRICT === "1";
// ユーザー名はURLに埋め込むため、想定外の文字列を弾く。
if (!username || !/^[a-z0-9_]{1,100}$/i.test(username))
  throw new Error("ZENN_USERNAMEに本人のZennユーザー名を指定してください。");
try {
  const response = await fetch(`https://zenn.dev/${username}/feed?all=1`, {
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Zenn RSS: HTTP ${response.status}`);
  const xml = await response.text();
  const feedItems = parseFeed(xml, username);
  // RSSにない絵文字・いいね数を記事APIで補完する。個別取得に失敗しても
  // RSSの項目自体は残し、同期全体は失敗させない。
  const items = await Promise.all(
    feedItems.map(async (item) => {
      const slug = item.url.split("/").at(-1);
      if (!slug) return item;
      try {
        const metadataResponse = await fetch(
          `https://zenn.dev/api/articles/${encodeURIComponent(slug)}`,
          { signal: AbortSignal.timeout(10000) },
        );
        if (!metadataResponse.ok) return item;
        const metadata = await metadataResponse.json();
        const article = metadata?.article;
        return {
          ...item,
          ...(typeof article?.emoji === "string"
            ? { emoji: article.emoji }
            : {}),
          ...(Number.isInteger(article?.liked_count) && article.liked_count >= 0
            ? { likes: article.liked_count }
            : {}),
        };
      } catch {
        return item;
      }
    }),
  );
  await writeFile(
    file,
    `${JSON.stringify({ username, syncedAt: new Date().toISOString(), items }, null, 2)}\n`,
  );
  console.log(
    `Zenn記事を${items.length}件同期しました。再ビルドすると反映されます。`,
  );
  // 前回同期済みデータがあればそれを維持して正常終了する（ビルドを止めない）。
  // ただしstrict時は失敗を隠さず異常終了し、CIで気づけるようにする。
} catch (error) {
  const previous = JSON.parse(await readFile(file, "utf8").catch(() => "null"));
  if (!strict && previous?.username === username && previous.syncedAt) {
    console.warn(
      `::warning title=Zenn同期に失敗しました::前回の同期データ（${previous.syncedAt}）を維持します。${String(error)}`,
    );
  } else throw error;
}
