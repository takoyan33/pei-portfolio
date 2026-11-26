export default function Articles() {
  return (
    <section className="shell section">
      <p className="eyebrow">ENGINEERING NOTES</p>
      <h1>実装のノート</h1>
      <p className="lead">技術を選んだ理由と、つくりながら考えたこと。</p>
      <a className="note-row" href="/articles/static-and-api/">
        <span>Architecture</span>
        <h2>静的サイトとAPIを分ける理由</h2>
        <span>2026.11.26</span>
      </a>
      <a className="note-row" href="/articles/contact-security/">
        <span>Backend</span>
        <h2>問い合わせフォームの入力をどう守るか</h2>
        <span>2026.11.26</span>
      </a>
    </section>
  );
}
