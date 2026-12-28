// 制作実績の詳細をAPIから取得して表示する（静的ページのない作品用）。
// idはpropsかURLの ?id= で受け取り、Markdownは遅延読み込み＋HTML無効化で描画する。
import { lazy, Suspense, useEffect, useState } from "react";

import type { PortfolioDetail } from "../lib/content";
import { dateLabel, normalizeWorkBody, safeUrl } from "../lib/content";
import { getPortfolio } from "../lib/content-api";
import { workUrl } from "../lib/work-seo";
import { MockNotice } from "./ContentState";

const Markdown = lazy(() => import("react-markdown"));
export default function PortfolioArticle({ id }: { id?: string }) {
  const [item, setItem] = useState<PortfolioDetail | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const ids = id
      ? [id]
      : new URLSearchParams(window.location.search).getAll("id");
    setError("");
    if (ids.length !== 1 || !/^[a-z0-9-]{1,100}$/.test(ids[0])) {
      setError("制作実績が見つかりません。");
      return;
    }
    // 静的ページが存在する作品は正規URLへ寄せる（重複ページを作らない）。
    if (!id && /^\/portfolio\/\d+\/$/.test(workUrl(ids[0]))) {
      window.location.replace(workUrl(ids[0]));
      return;
    }
    getPortfolio(ids[0], controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setItem(data);
          document.title = `${data.title} | 阿部 舜平`;
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error ? error.message : "取得に失敗しました。",
          );
      });
    return () => controller.abort();
  }, [attempt, id]);
  return (
    <>
      <MockNotice />
      {error ? (
        <div className="content-state" role="alert">
          <h1>制作実績を表示できません</h1>
          <p>{error}</p>
          <button
            type="button"
            className="button button-outline"
            onClick={() => setAttempt((n) => n + 1)}
          >
            再試行
          </button>
        </div>
      ) : item ? (
        <article className="prose portfolio-article">
          {!id && <p className="eyebrow">制作実績</p>}
          {!id && <h1>{item.title}</h1>}
          <time dateTime={item.date}>{dateLabel(item.date)}</time>
          <div className="tags">
            {item.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
          {item.content.format === "markdown" ? (
            <Suspense fallback={<p role="status">本文を読み込み中…</p>}>
              <Markdown
                skipHtml
                urlTransform={safeUrl}
                components={{
                  h1: ({ children }) => <h2>{children}</h2>,
                }}
              >
                {normalizeWorkBody(item.content.body)}
              </Markdown>
            </Suspense>
          ) : (
            <div className="plain-content">{item.content.body}</div>
          )}
        </article>
      ) : (
        <p role="status">読み込み中…</p>
      )}
      <noscript>制作実績の取得にはJavaScriptを有効にしてください。</noscript>
    </>
  );
}
