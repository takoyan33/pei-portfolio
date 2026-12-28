// 制作実績本文の画像拡大ダイアログ。a.work-image-link のクリックを横取りして
// <dialog> で大きく表示する（リンク自体はJS無効時でも画像へ遷移できる）。
// SPで図が読めない問題への対応として、拡大・縮小ボタンとダブルタップで
// ズームでき、拡大中はスクロールで見たい部分へ移動できる。
// 閉じるボタンは画像に重ねず、上部のボタン行に置く。
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const STEP = 0.5;

export default function WorkImageViewer() {
  const [image, setImage] = useState<{ src: string; alt: string } | null>(null);
  const [scale, setScale] = useState(MIN_SCALE);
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
      setScale(MIN_SCALE);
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
  const zoom = (next: number) =>
    setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, next)));
  return createPortal(
    <dialog
      ref={dialog}
      className="work-image-dialog"
      aria-label={image.alt || "画像の拡大表示"}
      onClose={() => {
        setImage(null);
        setScale(MIN_SCALE);
        trigger.current?.focus();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") dialog.current?.close();
        if (event.key === "+" || event.key === "=") zoom(scale + STEP);
        if (event.key === "-") zoom(scale - STEP);
        if (event.key === "0") zoom(MIN_SCALE);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      <div className="work-image-toolbar">
        <button
          type="button"
          className="work-image-tool"
          aria-label="画像を縮小"
          aria-disabled={scale <= MIN_SCALE}
          onClick={() => zoom(scale - STEP)}
        >
          縮小
        </button>
        <span className="work-image-scale" aria-live="polite">
          {Math.round(scale * 100)}%
        </span>
        <button
          type="button"
          className="work-image-tool"
          aria-label="画像を拡大"
          aria-disabled={scale >= MAX_SCALE}
          onClick={() => zoom(scale + STEP)}
        >
          拡大
        </button>
        <button
          type="button"
          className="work-image-close"
          onClick={() => dialog.current?.close()}
        >
          閉じる
        </button>
      </div>
      <div className="work-image-viewport">
        <img
          src={image.src}
          alt={image.alt}
          style={
            scale > MIN_SCALE
              ? {
                  width: `${scale * 100}%`,
                  maxWidth: "none",
                  maxHeight: "none",
                  height: "auto",
                }
              : undefined
          }
          onDoubleClick={() =>
            zoom(scale > MIN_SCALE ? MIN_SCALE : MIN_SCALE + 1)
          }
        />
      </div>
      <p className="work-image-hint">
        ダブルタップ、または拡大ボタンで大きく表示できます。
      </p>
    </dialog>,
    document.body,
  );
}
