// 静的生成される制作実績の詳細ページ本体。本文はビルド時に焼き込まれた
// virtual:work-content から引く。id=9（本サイト）だけアーキテクチャ図を追加表示する。
import content from "virtual:work-content";
import entries from "../data/work-seo.json";
import { workUrl } from "../lib/work-seo";
import WorkArticle from "./WorkArticle";

export default function WorkPage({ id }: { id: string }) {
  const entry = entries[id as keyof typeof entries];
  const work = content[id];
  // 前後ナビゲーションは日付の昇順で決める。
  const ordered = Object.values(content).sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const position = ordered.findIndex((item) => item.id === id);
  const previous = position > 0 ? ordered[position - 1] : undefined;
  const next = position >= 0 ? ordered[position + 1] : undefined;
  return (
    <section className="shell section collection-page">
      <nav className="breadcrumb" aria-label="パンくず">
        <a href="/">トップ</a>
        <span className="breadcrumb-arrow" aria-hidden="true">
          &gt;
        </span>
        <a href="/portfolio/">制作実績</a>
        <span className="breadcrumb-arrow" aria-hidden="true">
          &gt;
        </span>
        <span aria-current="page">詳細</span>
      </nav>
      {entry && (
        <header className="work-page-intro">
          <p className="eyebrow">制作実績</p>
          <h1>{entry.title}</h1>
          <p>{entry.description}</p>
        </header>
      )}
      {id === "9" && (
        <figure className="work-architecture">
          <figcaption>サイトのアーキテクチャ</figcaption>
          <a
            className="work-image-link"
            href="/images/portfolio/pei-architecture.svg"
            aria-label="サイトのアーキテクチャ図を拡大"
          >
            <img
              src="/images/portfolio/pei-architecture.svg"
              alt="Zennの同期からVoidの静的生成、CloudflareのFE、Hono APIとD1への構成図"
              width="1920"
              height="1080"
            />
          </a>
        </figure>
      )}
      {work ? (
        <>
          <WorkArticle work={work} />
          <nav className="work-detail-navigation" aria-label="制作実績の前後">
            {previous && (
              <a href={workUrl(previous.id)}>
                <span className="work-detail-label">← 前の作品</span>
                <strong>{previous.title}</strong>
              </a>
            )}
            {next && (
              <a href={workUrl(next.id)}>
                <span className="work-detail-label">次の作品 →</span>
                <strong>{next.title}</strong>
              </a>
            )}
            <a href="/portfolio/">
              <span className="work-detail-label">制作実績一覧へ</span>
            </a>
          </nav>
        </>
      ) : (
        <p className="content-state">制作実績が見つかりません。</p>
      )}
    </section>
  );
}
