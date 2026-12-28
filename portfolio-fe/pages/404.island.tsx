// 404ページ。存在しないURLへのアクセス時に表示する。
export default function NotFound() {
  return (
    <section className="shell section">
      <p className="eyebrow">404 / ページが見つかりません</p>
      <h1>ページが見つかりません</h1>
      <p>URLが変更されたか、ページが存在しません。</p>
      <a className="button button-primary" href="/">
        トップへ戻る
      </a>
    </section>
  );
}
