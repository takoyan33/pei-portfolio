// ページ別のtitle / description / OGP / canonicalを組み立てる共通ヘルパー。
// *.server.ts の defineHead から使う。表示名は「阿部 舜平」に統一する
// （ロゴの pei. はブランド表記として残す）。
export const SITE_ORIGIN = "https://pei-portflolio.harrier2070.workers.dev";
export const SITE_NAME = "阿部 舜平";
const DEFAULT_OG_IMAGE = "/images/og/work-9.png";

export type PageHeadOptions = {
  /** titleTemplate（%s | 阿部 舜平）へ入るページ名 */
  title: string;
  description: string;
  /** canonical・og:urlにするパス（例: "/portfolio/"）。省略時は出力しない */
  path?: string;
  type?: "website" | "article";
  /** OGP画像のパス。省略時はサイト共通画像 */
  image?: string;
  /** 404やクエリ依存ページなど、検索掲載しないページ用 */
  noindex?: boolean;
};

export function pageHead({
  title,
  description,
  path,
  type = "website",
  image = DEFAULT_OG_IMAGE,
  noindex = false,
}: PageHeadOptions) {
  const url = path ? `${SITE_ORIGIN}${path}` : undefined;
  const fullTitle = `${title} | ${SITE_NAME}`;
  return {
    title,
    meta: [
      { name: "description", content: description },
      ...(noindex ? [{ name: "robots", content: "noindex, follow" }] : []),
      { property: "og:type", content: type },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "ja_JP" },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      ...(url ? [{ property: "og:url", content: url }] : []),
      { property: "og:image", content: `${SITE_ORIGIN}${image}` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: fullTitle },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: `${SITE_ORIGIN}${image}` },
    ],
    link: url ? [{ rel: "canonical", href: url }] : [],
  };
}
