// プロフィール下部：経歴／職歴のタブ切り替えと資格一覧。
// データはビルド時に焼き込まれた公開コンテンツをpropsで受け取る。
import { useRef, useState } from "react";
import { type License, monthLabel, type TimelineItem } from "../lib/profile";

// 年月付きのタイムライン表示（経歴・職歴で共用）。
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
export default function AboutProfile({
  history,
  career,
  licenses,
}: {
  history: TimelineItem[];
  career: TimelineItem[];
  licenses: License[];
}) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const panels = [history, career];
  return (
    <>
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
              }}
              // タブのキーボード操作。タブは2枚なので左右キーとも相手へ移動する。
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
          >
            <Timeline items={panel} />
          </div>
        ))}
      </section>
      <section className="profile-section" aria-labelledby="licenses-heading">
        <p className="eyebrow">学びの記録</p>
        <h2 id="licenses-heading">資格</h2>
        {licenses.length ? (
          <table className="license-table">
            <caption className="sr-only">取得年月と資格名</caption>
            <thead>
              <tr>
                <th scope="col">取得年月</th>
                <th scope="col">資格名</th>
              </tr>
            </thead>
            <tbody>
              {licenses.map((item) => (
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
        )}
      </section>
    </>
  );
}
