// ヘッダーのロゴとナビゲーション。狭い画面ではハンバーガーメニューになる。
// 現在地はaria-currentと視覚表示（太字・下線）で示す。パスは静的生成時に
// 分からないため、表示後にwindow.locationから判定する（currentPathはテスト用）。
import { useEffect, useRef, useState } from "react";

const NAV_ITEMS = [
  { href: "/about/", label: "About", section: "/about" },
  { href: "/portfolio/", label: "制作実績", section: "/portfolio" },
  { href: "/blog/", label: "記事", section: "/blog" },
  {
    href: "/contact/",
    label: "お問い合わせ",
    section: "/contact",
    className: "nav-contact",
  },
] as const;

// 末尾スラッシュの有無を吸収して現在地を判定する。
// 一致するページ自体は"page"、詳細ページなど配下のページは"true"を返す。
function ariaCurrentFor(pathname: string, section: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === section) return "page" as const;
  if (path.startsWith(`${section}/`)) return "true" as const;
  return undefined;
}

export default function SiteNavigation({
  currentPath,
}: {
  currentPath?: string;
} = {}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pathname, setPathname] = useState(currentPath ?? "");
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (currentPath === undefined) setPathname(window.location.pathname);
  }, [currentPath]);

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
      <a
        className="wordmark"
        href="/"
        aria-current={pathname === "/" ? "page" : undefined}
      >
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
        {NAV_ITEMS.map((item) => (
          <a
            key={item.href}
            className={"className" in item ? item.className : undefined}
            href={item.href}
            aria-current={ariaCurrentFor(pathname, item.section)}
            onClick={() => setMenuOpen(false)}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </div>
  );
}
