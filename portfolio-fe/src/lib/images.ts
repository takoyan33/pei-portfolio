// WebP派生画像のsrcset生成。派生ファイルは scripts/optimize-images.ts の
// Viteプラグインがdev/build時に生成し、対応表 src/data/image-variants.json
// だけをコミットする。対応表にない
// 画像（外部URL・新規追加直後のPNG等）は元のsrcのまま表示する。
// 元PNGの方が軽い画像では、候補に元PNG自体が混ざることがある。
import variants from "../data/image-variants.json";

type ImageVariant = { src: string; width: number };
const variantMap = variants as Record<string, ImageVariant[]>;

export function imageSrcSet(
  src: string,
): { srcSet: string; type?: string } | undefined {
  const list = variantMap[src];
  if (!list?.length) return undefined;
  const srcSet = list
    .map((variant) => `${variant.src} ${variant.width}w`)
    .join(", ");
  // 候補がすべてWebPのときだけtypeを付け、未対応ブラウザを元画像へ逃がす。
  const type = list.every((variant) => variant.src.endsWith(".webp"))
    ? "image/webp"
    : undefined;
  return { srcSet, type };
}
