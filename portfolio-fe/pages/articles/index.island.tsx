// 技術記事（手書きMarkdown）の一覧。個別ページは同ディレクトリの .md が担う。
export default function Articles() {
  return (
    <section className="shell section">
      <nav className="breadcrumb" aria-label="パンくず">
        <a href="/">トップ</a>
        <span className="breadcrumb-arrow" aria-hidden="true">
          &gt;
        </span>
        <a href="/blog/">記事</a>
        <span className="breadcrumb-arrow" aria-hidden="true">
          &gt;
        </span>
        <span aria-current="page">実装のノート</span>
      </nav>
      <p className="eyebrow">技術記事</p>
      <h1>実装のノート</h1>
      <p className="lead">技術を選んだ理由と、つくりながら考えたこと。</p>
      <a className="note-row" href="/articles/static-and-api/">
        <span>設計</span>
        <h2>静的サイトとAPIを分ける理由</h2>
        <span>2026.11.26</span>
      </a>
      <a className="note-row" href="/articles/contact-security/">
        <span>バックエンド</span>
        <h2>問い合わせフォームの入力をどう守るか</h2>
        <span>2026.11.26</span>
      </a>
    </section>
  );
}
