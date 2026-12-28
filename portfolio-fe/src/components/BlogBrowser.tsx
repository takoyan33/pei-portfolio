// Zenn記事一覧。初期値は同期済みJSON（zenn.json）で、MSW有効時のみモックに差し替える。
// compact（トップ用）は3件表示、通常は9件ずつのページング＋おすすめ記事付き。
import { useEffect, useState } from "react";
import * as v from "valibot";
import { dateLabel, type Feed, feedSchema, pageNumber } from "../lib/content";
import { mockEnabled, prepareMocks } from "../lib/content-api";
import { LoadError, MockNotice } from "./ContentState";
export default function BlogBrowser({
  initial,
  compact = false,
}: {
  initial: Feed;
  compact?: boolean;
}) {
  const [feed, setFeed] = useState(initial);
  const [page, setPage] = useState(1);
  const [ready, setReady] = useState(!mockEnabled);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!mockEnabled) return;
    const controller = new AbortController();
    setBusy(true);
    setError(false);
    prepareMocks()
      .then(() => fetch("/__mock/zenn", { signal: controller.signal }))
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return v.parse(feedSchema, await r.json());
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setFeed(data);
          setReady(true);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [attempt]);
  // ?page= と表示ページを同期する。compact時はURLを触らない。
  // 不正な値はpageNumberで丸めてURLも正規化する。
  useEffect(() => {
    if (compact || !ready) return;
    const sync = () => {
      const url = new URL(window.location.href);
      const values = url.searchParams.getAll("page");
      const next = pageNumber(
        values.length === 1 ? values[0] : null,
        feed.items.length,
      );
      setPage(next);
      if (next === 1) url.searchParams.delete("page");
      else url.searchParams.set("page", String(next));
      window.history.replaceState(null, "", url);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [feed.items.length, compact, ready]);
  function change(next: number) {
    const url = new URL(window.location.href);
    if (next === 1) url.searchParams.delete("page");
    else url.searchParams.set("page", String(next));
    window.history.pushState(null, "", url);
    setPage(next);
  }
  const visible = compact
    ? feed.items.slice(0, 3)
    : feed.items.slice((page - 1) * 9, page * 9);
  // おすすめは現在表示中の記事を除いた先頭4件。
  const recommended = feed.items
    .filter((item) => !visible.some((current) => current.id === item.id))
    .slice(0, 4);
  const totalPages = Math.ceil(feed.items.length / 9);
  return (
    <div className={compact ? "home-preview" : undefined}>
      <MockNotice compact={compact} />
      <div className={compact ? "sr-only" : "collection-toolbar"}>
        <p aria-live="polite">
          {busy
            ? "読み込み中…"
            : error
              ? "取得に失敗しました"
              : `全${feed.items.length}件`}
        </p>
        {!compact && feed.syncedAt && (
          <span className="muted">最終更新日 {dateLabel(feed.syncedAt)}</span>
        )}
      </div>
      {error && <LoadError retry={() => setAttempt((n) => n + 1)} />}
      <div className={compact ? "" : "blog-layout"}>
        <div>
          <div className="blog-list">
            {visible.map((item) => (
              <a
                className="blog-card"
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="blog-mark" aria-hidden="true">
                  {item.emoji || "Z"}
                </span>
                <div>
                  <div className="blog-card-meta">
                    <time dateTime={item.publishedAt}>
                      {dateLabel(item.publishedAt)}
                    </time>
                    <span className="blog-source-tag">Zenn</span>
                  </div>
                  <div className={compact ? "blog-title-row" : undefined}>
                    {compact ? <h3>{item.title}</h3> : <h2>{item.title}</h2>}
                    {item.likes !== undefined && (
                      <span className="blog-likes">♡ {item.likes}</span>
                    )}
                  </div>
                  <span className="sr-only">別タブで開きます</span>
                </div>
              </a>
            ))}
          </div>
          {!busy && !error && feed.items.length === 0 && (
            <p className="content-state">公開記事は準備中です。</p>
          )}
          {!compact && totalPages > 1 && (
            <nav className="pagination" aria-label="記事のページ切り替え">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => change(page - 1)}
              >
                前へ
              </button>
              {Array.from({ length: totalPages }, (_, i) => (
                <button
                  type="button"
                  key={i + 1}
                  aria-current={page === i + 1 ? "page" : undefined}
                  disabled={page === i + 1}
                  onClick={() => change(i + 1)}
                >
                  {i + 1}
                </button>
              ))}
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => change(page + 1)}
              >
                次へ
              </button>
            </nav>
          )}
        </div>
        {!compact && recommended.length > 0 && (
          <aside className="blog-aside">
            <h2>おすすめ記事</h2>
            {recommended.map((item) => (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                key={item.id}
              >
                <time dateTime={item.publishedAt}>
                  {dateLabel(item.publishedAt)}
                </time>
                <h3>{item.title}</h3>
                {item.likes !== undefined && (
                  <span className="blog-likes">♡ {item.likes}</span>
                )}
                <span className="blog-source-tag">Zenn</span>
                <span className="sr-only">別タブで開きます</span>
              </a>
            ))}
          </aside>
        )}
      </div>
      <noscript>
        <p>Zennの記事一覧</p>
        {initial.items.map((item) => (
          <p key={item.id}>
            <a href={item.url}>{item.title}</a>
          </p>
        ))}
      </noscript>
    </div>
  );
}
