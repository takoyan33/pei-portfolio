import Markdown from "react-markdown";
import type { PortfolioDetail } from "../lib/content";
import { dateLabel, safeUrl, withoutLeadingTitle } from "../lib/content";

function ExpandableImage({ src, alt }: { src?: string; alt?: string }) {
  const url = src ? safeUrl(src) : "";
  if (!url) return null;
  return (
    <a
      className="work-image-link"
      href={url}
      aria-label={`${alt || "画像"}を拡大`}
    >
      <img src={url} alt={alt ?? ""} loading="lazy" />
    </a>
  );
}

export default function WorkArticle({ work }: { work: PortfolioDetail }) {
  return (
    <article className="prose portfolio-article">
      <time dateTime={work.date}>{dateLabel(work.date)}</time>
      <div className="tags">
        {work.tags.map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
      {work.content.format === "markdown" ? (
        <Markdown
          skipHtml
          urlTransform={safeUrl}
          components={{
            img: ({ src, alt }) => <ExpandableImage src={src} alt={alt} />,
          }}
        >
          {withoutLeadingTitle(work.content.body)}
        </Markdown>
      ) : (
        <div className="plain-content">{work.content.body}</div>
      )}
    </article>
  );
}
