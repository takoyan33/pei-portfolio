import { defineConfig } from "void/config";

// CSPは実測した外部読み込みだけを許可する。
// - script/frame: Turnstile（challenges.cloudflare.com）のapi.jsとiframe
// - connect: 公開API（本番オリジンとローカル開発用8787）と同一オリジン（MSW含む）
// - style: ShikiのインラインstyleとTurnstileウィジェットの寸法指定があるため
//   'unsafe-inline' が必要。script側は許可しない。
// - font: Noto Sans JPをGoogle Fontsから読み込むため、CSSは
//   fonts.googleapis.com、フォント本体はfonts.gstatic.comを許可する。
// - scriptのsha256は @void/md がMarkdownページへ出すコードコピー用
//   インラインscript（/articles/配下のMarkdownページ）のハッシュ。Void更新で
//   インラインscriptが変わったらこの値も更新すること（変わっても
//   影響はそのページのコピーボタンだけ）。
// 画像は同一オリジン（/images/...）だけを読み込んでいるため img-src は
// 'self' と data: に絞る。本文Markdownへ外部画像URLを書いても表示されない。
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com 'sha256-qazhpgdiAJTpwjlS07R+BIZrB4KXY9662nLxyvrHK3Y='",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://api-pei-portflolio.harrier2070.workers.dev http://localhost:8787 http://127.0.0.1:8787",
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// HTMLは毎回再検証させる（新しいハッシュ付きアセットへの参照を
// 古いHTMLが掴み続けないため）。ハッシュ付きJS/CSSは不変、
// ハッシュなし画像は1週間＋裏側再検証で再検証リクエストを減らす。
// 画像は同名で差し替える運用のため、差し替えの反映は最大で
// max-age（1週間）遅れることがある点に注意する。
const htmlCacheControl = "Cache-Control: public, max-age=0, must-revalidate";
const immutableCacheControl =
  "Cache-Control: public, max-age=31536000, immutable";
const imageCacheControl =
  "Cache-Control: public, max-age=604800, stale-while-revalidate=86400";

export default defineConfig({
  output: "static",
  cloudflare: {
    name: "pei-portflolio",
    account_id: "51fd0c04bc62e5d662c0cf553982ca55",
  },
  routing: {
    // httpで来たリクエストを308でhttpsへ寄せる（localhostは除く）。
    // 静的アセットもWorker経由になるため全パスに効く。
    alwaysUseHttps: true,
    // 正規URLは末尾スラッシュ付き（内部リンク・canonical・仕様書が
    // すべてスラッシュ付きのため、配信側をそちらへ合わせる）。
    // スラッシュなしURLはスラッシュ付きへリダイレクトされる。
    trailingSlash: true,
    // _headersファイルではなくrouting.headersを使う。Voidはこの規則を
    // Workerへ組み込み、静的アセット含め全応答へ適用する
    // （代わりに全リクエストがWorkerを通る）。
    // 同名ヘッダーは後にマッチした規則が勝つため、全体規則を先に置く。
    headers: {
      "/*": [
        `Content-Security-Policy: ${contentSecurityPolicy}`,
        "X-Content-Type-Options: nosniff",
        "Referrer-Policy: strict-origin-when-cross-origin",
        "X-Frame-Options: DENY",
        "Strict-Transport-Security: max-age=31536000; includeSubDomains",
        "Cross-Origin-Opener-Policy: same-origin",
        "Cross-Origin-Resource-Policy: same-origin",
        "Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()",
        htmlCacheControl,
      ],
      "/assets/*.js": [immutableCacheControl],
      "/assets/*.css": [immutableCacheControl],
      "/images/*": [imageCacheControl],
      "/favicon.svg": [imageCacheControl],
      // MSWのService Workerは更新を拾えるよう毎回再検証させる。
      "/mockServiceWorker.js": ["Cache-Control: no-cache"],
    },
  },
  head: {
    // ページ別title/description/OGP/canonicalは各 *.server.ts の pageHead() が担う。
    // ここは未定義ページ向けのフォールバック。
    title: "阿部 舜平 — ポートフォリオ",
    titleTemplate: "%s | 阿部 舜平",
    htmlAttrs: { lang: "ja" },
    meta: [
      { charset: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      {
        name: "description",
        content:
          "阿部 舜平のポートフォリオ。制作実績と、実装の背景にある設計判断をまとめています。",
      },
    ],
    link: [
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      // Noto Sans JPはGoogle Fontsから読み込む。unicode-rangeで分割配信されるため
      // ブラウザは使用する文字のサブセットだけを取得し、セルフホストで全サブセットを
      // 配布物に含めるより軽い。使用ウェイト（400/600/700/800）のみに絞り、
      // display=swapで読み込み中もフォールバックフォントで本文を表示する。
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossorigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;600;700;800&display=swap",
      },
    ],
  },
});
