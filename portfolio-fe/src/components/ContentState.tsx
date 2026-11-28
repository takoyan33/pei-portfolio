import { mockEnabled } from "../lib/content-api";
export function MockNotice() {
  return mockEnabled ? (
    <p className="mock-notice">
      MSW プレビュー：サンプルデータです。実際の制作実績・記事ではありません。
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
