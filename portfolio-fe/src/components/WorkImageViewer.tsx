// 制作実績本文の画像拡大ダイアログ。a.work-image-link のクリックを横取りして
// <dialog> で大きく表示する（リンク自体はJS無効時でも画像へ遷移できる）。
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function WorkImageViewer() {
  const [image, setImage] = useState<{ src: string; alt: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  useEffect(() => {
    // 修飾キー付きクリック（新規タブ等）はブラウザの既定動作を優先する。
    function open(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>("a.work-image-link")
          : null;
      const picture = link?.querySelector("img");
      if (!link || !picture) return;
      event.preventDefault();
      trigger.current = link;
      setImage({ src: link.href, alt: picture.alt });
    }
    document.addEventListener("click", open);
    return () => document.removeEventListener("click", open);
  }, []);
  // 画像がセットされたらモーダルを開く。閉じたら元のリンクへフォーカスを戻す。
  useEffect(() => {
    if (image && !dialog.current?.open) dialog.current?.showModal();
  }, [image]);
  if (!image) return null;
  return createPortal(
    <dialog
      ref={dialog}
      className="work-image-dialog"
      aria-label={image.alt || "画像の拡大表示"}
      onClose={() => {
        setImage(null);
        trigger.current?.focus();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") dialog.current?.close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      <button
        type="button"
        className="work-image-close"
        onClick={() => dialog.current?.close()}
      >
        閉じる
      </button>
      <img src={image.src} alt={image.alt} />
    </dialog>,
    document.body,
  );
}
