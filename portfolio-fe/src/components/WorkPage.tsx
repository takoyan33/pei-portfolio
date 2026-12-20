import content from "virtual:work-content";
import Markdown from "react-markdown";
import entries from "../data/work-seo.json";
import { dateLabel, safeUrl, withoutLeadingTitle } from "../lib/content";

export default function WorkPage({ id }: { id: string }) {
  const entry = entries[id as keyof typeof entries];
  const work = content[id];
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
      {work ? (
        <article className="prose portfolio-article">
          <time dateTime={work.date}>{dateLabel(work.date)}</time>
          <div className="tags">
            {work.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
          {work.content.format === "markdown" ? (
            <Markdown skipHtml urlTransform={safeUrl}>
              {withoutLeadingTitle(work.content.body)}
            </Markdown>
          ) : (
            <div className="plain-content">{work.content.body}</div>
          )}
        </article>
      ) : (
        <p className="content-state">制作実績が見つかりません。</p>
      )}
    </section>
  );
}
