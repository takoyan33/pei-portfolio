import { useEffect, useState } from "react";
import type { Portfolio } from "../lib/content";
import { dateLabel, safeUrl } from "../lib/content";
import { getPortfolios } from "../lib/content-api";
import { LoadError, MockNotice } from "./ContentState";
export default function PortfolioBrowser({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [order, setOrder] = useState("new");
  const [items, setItems] = useState<Portfolio[] | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (compact) return;
    const sync = () => {
      const url = new URL(window.location.href);
      const values = url.searchParams.getAll("order");
      const value = values.length === 1 && values[0] === "old" ? "old" : "new";
      setOrder(value);
      if (value === "new") url.searchParams.delete("order");
      window.history.replaceState(null, "", url);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [compact]);
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError(false);
    getPortfolios(order, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setItems(data.items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [order, attempt]);
  function change(value: string) {
    const url = new URL(window.location.href);
    if (value === "new") url.searchParams.delete("order");
    else url.searchParams.set("order", value);
    window.history.replaceState(null, "", url);
    setOrder(value);
  }
  return (
    <div className={compact ? "home-preview" : undefined}>
      <MockNotice compact={compact} />
      <div className={compact ? "sr-only" : "collection-toolbar"}>
        <p aria-live="polite">
          {busy
            ? "読み込み中…"
            : error
              ? "取得に失敗しました"
              : `全${items?.length ?? 0}件`}
        </p>
        {!compact && (items?.length ?? 0) > 1 && (
          <label>
            並び順
            <select value={order} onChange={(e) => change(e.target.value)}>
              <option value="new">新しい順</option>
              <option value="old">古い順</option>
            </select>
          </label>
        )}
      </div>
      {error && (
        <>
          <LoadError retry={() => setAttempt((n) => n + 1)} />
          {items && <p>前回取得した内容を表示しています。</p>}
        </>
      )}
      {!busy && !error && items?.length === 0 && (
        <p className="content-state">制作物は準備中です。</p>
      )}
      <div className="portfolio-grid" aria-busy={busy}>
        {(compact ? items?.slice(0, 3) : items)?.map((item) => (
          <a
            className="portfolio-card"
            href={`/portfolio/detail/?id=${encodeURIComponent(item.id)}`}
            key={item.id}
          >
            {!compact && (
              <div className="portfolio-image">
                <span aria-hidden="true">{item.title}</span>
                {item.thumbnail && safeUrl(item.thumbnail.src) && (
                  <img
                    src={safeUrl(item.thumbnail.src)}
                    alt={item.thumbnail.alt}
                    width={item.thumbnail.width}
                    height={item.thumbnail.height}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.hidden = true;
                    }}
                  />
                )}
              </div>
            )}
            <div className="portfolio-card-body">
              <time dateTime={item.date}>{dateLabel(item.date)}</time>
              {compact ? <h3>{item.title}</h3> : <h2>{item.title}</h2>}
              {item.summary && <p>{item.summary}</p>}
              {!compact && (
                <div className="tags">
                  {item.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              )}
              {!compact && item.responsibilities.length > 0 && (
                <p className="muted">
                  担当：{item.responsibilities.join(" / ")}
                </p>
              )}
              {!compact && <span className="text-link">制作の背景を読む</span>}
            </div>
          </a>
        ))}
      </div>
      <noscript>制作実績の取得にはJavaScriptを有効にしてください。</noscript>
    </div>
  );
}
