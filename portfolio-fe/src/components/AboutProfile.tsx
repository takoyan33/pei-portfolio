import { useEffect, useRef, useState } from "react";
import * as v from "valibot";
import { getJson } from "../lib/content-api";
import {
  type License,
  licensesSchema,
  monthLabel,
  type TimelineItem,
  timelinesSchema,
} from "../lib/profile";
import { MockNotice } from "./ContentState";

function useProfileData<T>(
  path: string,
  parse: (data: unknown) => T,
  enabled = true,
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(enabled);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setBusy(true);
    setError(false);
    getJson(path, controller.signal)
      .then((raw) => {
        const result = parse(raw);
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [path, parse, enabled, attempt]);
  return { data, error, busy, retry: () => setAttempt((n) => n + 1) };
}
const parseTimeline = (data: unknown) => v.parse(timelinesSchema, data).items;
const parseLicenses = (data: unknown) => v.parse(licensesSchema, data).items;
function DataStatus({
  busy,
  error,
  retry,
}: {
  busy: boolean;
  error: boolean;
  retry: () => void;
}) {
  return (
    <>
      <p role="status">{busy ? "読み込み中…" : ""}</p>
      {error && (
        <div role="alert" className="content-state">
          <p>読み込めませんでした。時間をおいてお試しください。</p>
          <button
            type="button"
            className="button button-outline"
            onClick={retry}
            disabled={busy}
          >
            再試行
          </button>
        </div>
      )}
    </>
  );
}
function Timeline({ items }: { items: TimelineItem[] }) {
  return items.length ? (
    <ol className="profile-timeline">
      {items.map((item) => (
        <li key={item.id}>
          <p className="muted">
            <time dateTime={item.startDate}>{monthLabel(item.startDate)}</time>
            {item.endDate && (
              <>
                {" "}
                〜{" "}
                <time dateTime={item.endDate}>{monthLabel(item.endDate)}</time>
              </>
            )}
          </p>
          <h3>{item.title}</h3>
          <p className="plain-content">{item.description}</p>
        </li>
      ))}
    </ol>
  ) : (
    <p className="content-state">公開できる情報は準備中です。</p>
  );
}
export default function AboutProfile() {
  const [active, setActive] = useState(0);
  const [careerLoaded, setCareerLoaded] = useState(false);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const history = useProfileData<TimelineItem[]>(
    "/api/v1/histories",
    parseTimeline,
  );
  const career = useProfileData<TimelineItem[]>(
    "/api/v1/jobs",
    parseTimeline,
    careerLoaded,
  );
  const licenses = useProfileData<License[]>("/api/v1/licenses", parseLicenses);
  const panels = [history, career];
  return (
    <>
      <MockNotice />
      <section className="profile-section" aria-labelledby="journey-heading">
        <p className="eyebrow">これまでの歩み</p>
        <h2 id="journey-heading">経歴と活動</h2>
        <div className="profile-tabs" role="tablist" aria-label="経歴と職歴">
          {["経歴", "職歴"].map((name, index) => (
            <button
              type="button"
              key={name}
              ref={(el) => {
                buttons.current[index] = el;
              }}
              id={`profile-tab-${index}`}
              role="tab"
              aria-controls={`profile-panel-${index}`}
              aria-selected={active === index}
              tabIndex={active === index ? 0 : -1}
              onClick={() => {
                setActive(index);
                if (index === 1) setCareerLoaded(true);
              }}
              onKeyDown={(event) => {
                const targets: Record<string, number> = {
                  ArrowRight: (index + 1) % 2,
                  ArrowLeft: (index + 1) % 2,
                  Home: 0,
                  End: 1,
                };
                const next = targets[event.key];
                if (next !== undefined) {
                  event.preventDefault();
                  buttons.current[next]?.focus();
                }
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {panels.map((panel, index) => (
          <div
            key={index === 0 ? "history" : "career"}
            id={`profile-panel-${index}`}
            role="tabpanel"
            aria-labelledby={`profile-tab-${index}`}
            hidden={active !== index}
            aria-busy={panel.busy}
          >
            <DataStatus {...panel} />
            {panel.data && <Timeline items={panel.data} />}
          </div>
        ))}
      </section>
      <section className="profile-section" aria-labelledby="licenses-heading">
        <p className="eyebrow">学びの記録</p>
        <h2 id="licenses-heading">資格</h2>
        <DataStatus {...licenses} />
        {licenses.data &&
          (licenses.data.length ? (
            <table className="license-table">
              <caption className="sr-only">取得年月と資格名</caption>
              <thead>
                <tr>
                  <th scope="col">取得年月</th>
                  <th scope="col">資格名</th>
                </tr>
              </thead>
              <tbody>
                {licenses.data.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <time dateTime={item.acquiredAt}>
                        {monthLabel(item.acquiredAt)}
                      </time>
                    </td>
                    <td>{item.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="content-state">公開している資格情報はありません。</p>
          ))}
      </section>
      <noscript>
        経歴・職歴・資格の取得にはJavaScriptを有効にしてください。
      </noscript>
    </>
  );
}
