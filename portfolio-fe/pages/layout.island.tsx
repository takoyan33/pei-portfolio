import type { ReactNode } from "react";
import { site } from "../src/lib/site";
import "../src/style.css";
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">
        本文へスキップ
      </a>
      <header className="site-header">
        <a className="wordmark" href="/">
          pei<span>.</span>
        </a>
        <nav aria-label="メインナビゲーション">
          <a href="/#work">Work</a>
          <a href="/articles/">Notes</a>
          <a href="/#about">About</a>
          <a className="nav-contact" href="/contact/">
            Contact
          </a>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer>
        <a className="wordmark" href="/">
          pei<span>.</span>
        </a>
        <p>つくる。その理由も、残す。</p>
        <div>
          {site.github && <a href={site.github}>GitHub</a>}
          <a href="/contact/">Contact</a>
          <span>© {new Date().getFullYear()} Pei</span>
        </div>
      </footer>
    </>
  );
}
