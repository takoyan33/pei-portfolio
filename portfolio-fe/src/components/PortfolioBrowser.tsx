// 制作実績一覧。compact（トップ用）は横スライダー、通常はグリッド＋並び順切り替え。
// 並び順はURLの ?order= と同期する。データは焼き込み済みprops。
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Portfolio } from "../lib/content";
import { dateLabel, safeUrl } from "../lib/content";
import { workUrl } from "../lib/work-seo";
import OptimizedImage from "./OptimizedImage";

// カード単位で送る横スライダー。端ではaria-disabledで操作だけ止め（disabledにすると
// フォーカスが外れるため）、ユーザーのスクロール操作で
// アニメーションを中断する。prefers-reduced-motion時は即時移動。
function WorkSlider({ children }: { children: ReactNode }) {
  const track = useRef<HTMLElement>(null);
  const frame = useRef<number | null>(null);
  const destination = useRef<number | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () => {
      setEdges({
        start: element.scrollLeft <= 1,
        end:
          element.scrollLeft + element.clientWidth >= element.scrollWidth - 1,
      });
      const cards = element.querySelectorAll(".portfolio-card");
      setTotal(cards.length);
      const left = element.getBoundingClientRect().left;
      let nearest = 0;
      let nearestDistance = Number.POSITIVE_INFINITY;
      cards.forEach((card, index) => {
        const distance = Math.abs(card.getBoundingClientRect().left - left);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = index;
        }
      });
      // 端まで送ったときは最後のカードを現在位置として示す
      const atEnd =
        element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;
      setCurrent(atEnd && cards.length ? cards.length - 1 : nearest);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener("scroll", update, { passive: true });
    const cancel = () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
      destination.current = null;
      element.classList.remove("is-moving");
    };
    element.addEventListener("pointerdown", cancel);
    element.addEventListener("wheel", cancel, { passive: true });
    return () => {
      observer.disconnect();
      cancel();
      element.removeEventListener("scroll", update);
      element.removeEventListener("pointerdown", cancel);
      element.removeEventListener("wheel", cancel);
    };
  }, []);
  // 連打時もずれないよう、現在のスクロール位置ではなく目的地（destination）を
  // 基準に次のカード位置を探す。
  function move(direction: number) {
    const element = track.current;
    if (!element) return;
    if ((direction < 0 && edges.start) || (direction > 0 && edges.end)) return;
    const left = element.getBoundingClientRect().left;
    const start = element.scrollLeft;
    const reference = destination.current ?? start;
    const positions = Array.from(
      element.querySelectorAll(".portfolio-card"),
      (card) => card.getBoundingClientRect().left - left + start,
    );
    const position =
      direction > 0
        ? positions.find((value) => value > reference + 2)
        : positions.reverse().find((value) => value < reference - 2);
    if (position === undefined) return;
    const target = Math.max(
      0,
      Math.min(position, element.scrollWidth - element.clientWidth),
    );
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    destination.current = target;
    element.classList.add("is-moving");
    const finish = () => {
      element.scrollLeft = target;
      element.classList.remove("is-moving");
      frame.current = null;
      destination.current = null;
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    const started = performance.now();
    const animate = (now: number) => {
      const progress = Math.min((now - started) / 480, 1);
      const eased =
        progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
      element.scrollLeft = start + (target - start) * eased;
      if (progress < 1) frame.current = requestAnimationFrame(animate);
      else finish();
    };
    frame.current = requestAnimationFrame(animate);
  }
  return (
    <div className="work-slider">
      <section
        className="portfolio-grid work-slider-track"
        ref={track}
        aria-roledescription="カルーセル"
        aria-label="制作実績"
      >
        {children}
      </section>
      <div className="work-slider-footer">
        <p className="work-slider-progress" aria-live="polite">
          {total > 0 ? `${current + 1} / ${total}` : ""}
        </p>
        <div
          className="work-slider-bar"
          role="progressbar"
          aria-label="制作実績の表示位置"
          aria-valuemin={1}
          aria-valuemax={Math.max(total, 1)}
          aria-valuenow={current + 1}
        >
          <span
            className="work-slider-bar-fill"
            style={{
              width: total > 0 ? `${((current + 1) / total) * 100}%` : "0%",
            }}
          />
        </div>
        <div className="work-slider-controls">
          <button
            type="button"
            className="work-slider-button"
            aria-label="前の制作実績"
            aria-disabled={edges.start}
            onClick={() => move(-1)}
          >
            ←
          </button>
          <button
            type="button"
            className="work-slider-button"
            aria-label="次の制作実績"
            aria-disabled={edges.end}
            onClick={() => move(1)}
          >
            →
          </button>
        </div>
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
                  <OptimizedImage
                    src={safeUrl(item.thumbnail.src)}
                    alt={item.thumbnail.alt}
                    width={item.thumbnail.width}
                    height={item.thumbnail.height}
                    loading="lazy"
                    sizes="(max-width: 767px) 520px, 370px"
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
