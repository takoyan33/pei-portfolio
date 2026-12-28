// 制作実績の静的ページ用SEO情報（title/OGP/canonical）を work-seo.json から組み立てる。
// 未登録のidは汎用タイトルのみにフォールバックする。
import entries from "../data/work-seo.json";
import { pageHead } from "./page-head";

export function workHead(id: string) {
  const entry = entries[id as keyof typeof entries];
  if (!entry) return { title: "制作実績" };
  return pageHead({
    title: entry.title,
    description: entry.description,
    path: `/portfolio/${id}/`,
    type: "article",
    image: `/images/og/work-${id}.png`,
  });
}

// 静的ページがある作品は /portfolio/<id>/、それ以外は詳細ページへ ?id= で遷移する。
export function workUrl(id: string) {
  return Object.hasOwn(entries, id)
    ? `/portfolio/${id}/`
    : `/portfolio/detail/?id=${encodeURIComponent(id)}`;
}
