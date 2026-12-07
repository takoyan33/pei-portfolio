import type { ReactNode } from "react";
import { site } from "../src/lib/site";
import "../src/style.css";
import "../src/collections.css";
import "../src/home-preview.css";
import "../src/profile-contact.css";
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#main">
        本文へスキップ
      </a>
      <header className="site-header">
        <div className="site-header-inner">
          <a className="wordmark" href="/">
            pei<span>.</span>
          </a>
          <nav aria-label="メインナビゲーション">
            <a href="/about/">About</a>
            <a href="/portfolio/">制作実績</a>
            <a href="/blog">記事</a>
            <a className="nav-contact" href="/contact/">
              お問い合わせ
            </a>
          </nav>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer>
        <div className="site-footer-inner">
          <a className="wordmark" href="/">
            pei<span>.</span>
          </a>
          <p>つくる。その理由も、残す。</p>
          <div>
            {site.github && <a href={site.github}>GitHub</a>}
            <a href="/contact/">お問い合わせ</a>
            <a href="/privacy-policy/">プライバシーポリシー</a>
            <span>© {new Date().getFullYear()} Pei</span>
          </div>
        </div>
      </footer>
    </>
  );
}
