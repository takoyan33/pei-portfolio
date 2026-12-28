// 制作実績の詳細ページ共通レイアウト。画像拡大ダイアログ（WorkImageViewer）を
// ここで一度だけマウントし、本文中の画像リンクを拾えるようにする。
import type { ReactNode } from "react";
import WorkImageViewer from "../../../src/components/WorkImageViewer" with {
  island: "load",
};

export default function WorksLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <WorkImageViewer />
    </>
  );
}
