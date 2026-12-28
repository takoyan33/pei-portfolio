// WebP派生がある画像は<picture>でWebPを優先し、未対応ブラウザでは元画像へ
// フォールバックする。派生がない画像は通常の<img>として表示する。
import type { ImgHTMLAttributes } from "react";
import { imageSrcSet } from "../lib/images";

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  src: string;
  alt: string;
  /** 表示幅の目安。srcsetの候補選択に使う。 */
  sizes?: string;
};

export default function OptimizedImage({ src, alt, sizes, ...rest }: Props) {
  const variants = imageSrcSet(src);
  if (!variants) return <img src={src} alt={alt} {...rest} />;
  return (
    <picture className="optimized-picture">
      <source type={variants.type} srcSet={variants.srcSet} sizes={sizes} />
      <img src={src} alt={alt} {...rest} />
    </picture>
  );
}
