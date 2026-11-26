import type { ReactNode } from "react";
export default function ArticleLayout({ children }: { children: ReactNode }) {
  return <div className="prose-wrap">{children}</div>;
}
