// 技術記事（Markdown）ページ共通の本文ラッパー。
import type { ReactNode } from "react";
export default function ArticleLayout({ children }: { children: ReactNode }) {
  return <div className="prose-wrap">{children}</div>;
}
