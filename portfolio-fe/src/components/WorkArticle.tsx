// 静的生成される制作実績の本文表示。MarkdownはHTML無効化＋URL検証付きで描画し、
// 画像は拡大表示（WorkImageViewerが拾うリンク）に変換する。
import Markdown from "react-markdown";
import type { PortfolioDetail } from "../lib/content";
import { dateLabel, normalizeWorkBody, safeUrl } from "../lib/content";
import OptimizedImage from "./OptimizedImage";

// 安全でないURLの画像は出さない。クリックの横取りはWorkImageViewer側で行う。
function ExpandableImage({ src, alt }: { src?: string; alt?: string }) {
  const url = src ? safeUrl(src) : "";
  if (!url) return null;
  return (
    <a
      className="work-image-link"
      href={url}
      aria-label={`${alt || "画像"}を拡大`}
    >
      <OptimizedImage
        src={url}
        alt={alt ?? ""}
        loading="lazy"
        sizes="(max-width: 1200px) calc(100vw - 64px), 1096px"
      />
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
            // 本文見出しはページのh1より下の階層に揃える（h1の重複防止）
            h1: ({ children }) => <h2>{children}</h2>,
            img: ({ src, alt }) => <ExpandableImage src={src} alt={alt} />,
          }}
        >
          {normalizeWorkBody(work.content.body)}
        </Markdown>
      ) : (
        <div className="plain-content">{work.content.body}</div>
      )}
    </article>
  );
}
