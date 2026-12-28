// 全ページ共通レイアウト。CSSの読み込みもここに集約する。
// skip-linkはキーボード操作時に本文へ直接移動できるようにするため。
import type { ReactNode } from "react";
import SiteNavigation from "../src/components/SiteNavigation" with {
  island: "load",
};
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
          <SiteNavigation />
        </div>
      </header>
      <main id="main">{children}</main>
      <footer>
        <div className="site-footer-inner">
          <a className="wordmark" href="/">
            pei<span>.</span>
          </a>
          <div>
            {site.github && (
              <a className="footer-link" href={site.github}>
                GitHub
              </a>
            )}
            <a className="footer-link" href="/contact/">
              お問い合わせ
            </a>
            <a className="footer-link" href="/privacy-policy/">
              プライバシーポリシー
            </a>
            <span>© {new Date().getFullYear()} 阿部 舜平</span>
          </div>
        </div>
      </footer>
    </>
  );
}
