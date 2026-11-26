import type { ReactNode } from "react";
export default function ProjectLayout({ children }: { children: ReactNode }) {
  return <article className="prose shell section">{children}</article>;
}
