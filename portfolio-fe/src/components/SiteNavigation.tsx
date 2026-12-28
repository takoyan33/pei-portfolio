// ヘッダーのロゴとナビゲーション。狭い画面ではハンバーガーメニューになる。
import { useEffect, useRef, useState } from "react";

export default function SiteNavigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // Escapeでメニューを閉じ、フォーカスを開閉ボタンへ戻す。
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  // PC幅に戻ったら開いたままのモバイルメニューを閉じる。
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const onChange = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, []);

  return (
    <div className="site-header-content">
      <a className="wordmark" href="/">
        pei<span>.</span>
      </a>
      <button
        ref={menuButton}
        className="menu-button"
        type="button"
        aria-label={menuOpen ? "メニューを閉じる" : "メニューを開く"}
        aria-expanded={menuOpen}
        aria-controls="navigation"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span className="menu-icon" aria-hidden="true">
          <span className="menu-icon-line" />
          <span className="menu-icon-line" />
          <span className="menu-icon-line" />
        </span>
      </button>
      <nav
        id="navigation"
        className={`site-nav${menuOpen ? " is-open" : ""}`}
        aria-label="メインナビゲーション"
      >
        <a href="/about/" onClick={() => setMenuOpen(false)}>
          About
        </a>
        <a href="/portfolio/" onClick={() => setMenuOpen(false)}>
          制作実績
        </a>
        <a href="/blog/" onClick={() => setMenuOpen(false)}>
          記事
        </a>
        <a
          className="nav-contact"
          href="/contact/"
          onClick={() => setMenuOpen(false)}
        >
          お問い合わせ
        </a>
      </nav>
    </div>
  );
}
