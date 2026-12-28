// プロジェクト紹介（Markdown）ページ共通の本文ラッパー。
import type { ReactNode } from "react";
export default function ProjectLayout({ children }: { children: ReactNode }) {
  return <article className="prose shell section">{children}</article>;
}
