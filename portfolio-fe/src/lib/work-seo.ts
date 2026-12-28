// 制作実績の静的ページ用SEO情報（title/OGP/canonical）を work-seo.json から組み立てる。
// 未登録のidは汎用タイトルのみにフォールバックする。
import entries from "../data/work-seo.json";

const origin = "https://pei-portflolio.harrier2070.workers.dev";
export function workHead(id: string) {
  const entry = entries[id as keyof typeof entries];
  if (!entry) return { title: "制作実績" };
  const url = `${origin}/portfolio/${id}/`;
  return {
    title: entry.title,
    meta: [
      { name: "description", content: entry.description },
      { property: "og:type", content: "article" },
      { property: "og:title", content: entry.title },
      { property: "og:description", content: entry.description },
      { property: "og:url", content: url },
      { property: "og:image", content: `${origin}/images/og/work-${id}.png` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    link: [{ rel: "canonical", href: url }],
  };
}

// 静的ページがある作品は /portfolio/<id>/、それ以外は詳細ページへ ?id= で遷移する。
export function workUrl(id: string) {
  return Object.hasOwn(entries, id)
    ? `/portfolio/${id}/`
    : `/portfolio/detail/?id=${encodeURIComponent(id)}`;
}
