export default function NotFound() {
  return (
    <section className="shell section">
      <p className="eyebrow">404 / NOT FOUND</p>
      <h1>ページが見つかりません</h1>
      <p>URLが変更されたか、ページが存在しません。</p>
      <a className="button button-primary" href="/">
        トップへ戻る
      </a>
    </section>
  );
}
