// 一覧系画面で共用する状態表示：MSWプレビュー注記と、再試行付きエラー表示。
import { mockEnabled } from "../lib/content-api";
export function MockNotice({ compact = false }: { compact?: boolean }) {
  return mockEnabled ? (
    <p className={compact ? "mock-notice mock-notice-compact" : "mock-notice"}>
      {compact
        ? "MSW：表示確認用サンプル"
        : "MSW プレビュー：サンプルデータです。実際の実績・記事・プロフィールではありません。"}
    </p>
  ) : null;
}
export function LoadError({ retry }: { retry: () => void }) {
  return (
    <div className="content-state" role="alert">
      <p>読み込めませんでした。接続を確認して、もう一度お試しください。</p>
      <button className="button button-outline" type="button" onClick={retry}>
        再試行
      </button>
    </div>
  );
}
