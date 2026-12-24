import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Portfolio } from "../lib/content";
import { dateLabel, safeUrl } from "../lib/content";
import { workUrl } from "../lib/work-seo";

function WorkSlider({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () => {
      setEdges({
        start: element.scrollLeft <= 1,
        end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 1,
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", update);
    };
  }, []);
  function move(direction: number) {
    const element = track.current;
    if (!element) return;
    const left = element.getBoundingClientRect().left;
    const positions = Array.from(element.querySelectorAll(".portfolio-card"), (card) =>
      card.getBoundingClientRect().left - left,
    );
    const distance = direction > 0
      ? positions.find((position) => position > 2)
      : positions.reverse().find((position) => position < -2);
    if (distance === undefined) return;
    element.scrollBy({
      left: distance,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <div className="work-slider">
      <div className="portfolio-grid work-slider-track" ref={track}>
        {children}
      </div>
      <div className="work-slider-controls">
        <button type="button" aria-label="前の制作実績" disabled={edges.start} onClick={() => move(-1)}>←</button>
        <button type="button" aria-label="次の制作実績" disabled={edges.end} onClick={() => move(1)}>→</button>
      </div>
    </div>
  );
}
export default function PortfolioBrowser({
  compact = false,
  items,
}: {
  compact?: boolean;
  items: Portfolio[];
}) {
  const [order, setOrder] = useState("new");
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
  const sorted = [...items].sort((a, b) =>
    order === "old"
      ? a.date.localeCompare(b.date)
      : b.date.localeCompare(a.date),
  );
  function change(value: string) {
    const url = new URL(window.location.href);
    if (value === "new") url.searchParams.delete("order");
    else url.searchParams.set("order", value);
    window.history.replaceState(null, "", url);
    setOrder(value);
  }
  return (
    <div className={compact ? "home-preview" : undefined}>
      <div className={compact ? "sr-only" : "collection-toolbar"}>
        <p aria-live="polite">{`全${items.length}件`}</p>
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
      {items.length === 0 && (
        <p className="content-state">制作物は準備中です。</p>
      )}
      {(() => {
        const cards = sorted.map((item) => (
          <a className="portfolio-card" href={workUrl(item.id)} key={item.id}>
            {(!compact || item.thumbnail) && (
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
              {!compact && item.summary && <p>{item.summary}</p>}
              <div className="tags">
                {item.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              {!compact && item.responsibilities.length > 0 && (
                <p className="muted">
                  担当：{item.responsibilities.join(" / ")}
                </p>
              )}
            </div>
          </a>
        ));
        return compact ? (
          <WorkSlider>{cards}</WorkSlider>
        ) : (
          <div className="portfolio-grid">{cards}</div>
        );
      })()}
    </div>
  );
}
