import { site } from "../src/lib/site";
export default function Home() {
  return (
    <>
      <section className="hero shell">
        <div className="eyebrow">PEI / DESIGN & DEVELOPMENT</div>
        <h1>
          つくる、その先の
          <br />
          <span>使いやすさ</span>まで。
        </h1>
        <div className="hero-bottom">
          <p>
            画面から、その裏側の仕組みまで。
            <br />
            作品と、実装の背景にある設計判断をまとめています。
          </p>
          <a className="text-link" href="#work">
            制作したものを見る
          </a>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-orbit" />
          <div className="art-plane plane-one" />
          <div className="art-plane plane-two" />
          <div className="art-plane plane-three" />
          <span className="art-caption">INTERFACE / LOGIC / EXPERIENCE</span>
        </div>
      </section>
      <section id="work" className="section shell">
        <div className="section-heading">
          <div>
            <p className="eyebrow">SELECTED WORK</p>
            <h2>制作したもの</h2>
          </div>
          <span className="muted">設計から実装までの記録</span>
        </div>
        <a className="work-card" href="/projects/portfolio/">
          <div className="project-visual">
            <div className="mini-window">
              <div className="window-bar">
                <i />
                <i />
                <i />
              </div>
              <strong>
                pei<span>.</span>
              </strong>
              <p>
                つくる、その先の
                <br />
                使いやすさまで。
              </p>
              <div className="mini-line" />
              <div className="mini-panels">
                <div />
                <div />
                <div />
              </div>
            </div>
            <span className="visual-label">PORTFOLIO / WEB DEVELOPMENT</span>
          </div>
          <div className="project-info">
            <div className="eyebrow">PERSONAL PROJECT · 2026</div>
            <h3>Pei Portfolio</h3>
            <p>
              静的な作品紹介と、問い合わせを受け付けるAPI。役割を分けて構築するポートフォリオ。
            </p>
            <div className="tags">
              <span>Void / React</span>
              <span>Hono</span>
              <span>Cloudflare D1</span>
            </div>
            <span className="text-link">制作の背景を読む</span>
          </div>
        </a>
      </section>
      <section className="notes-section">
        <div className="shell section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">ENGINEERING NOTES</p>
              <h2>実装のノート</h2>
            </div>
            <a className="text-link" href="/articles/">
              記事一覧
            </a>
          </div>
          <a className="note-row" href="/articles/static-and-api/">
            <span className="muted">2026.11.26 / Architecture</span>
            <h3>静的サイトとAPIを分ける理由</h3>
            <span className="tag">設計メモ</span>
          </a>
          <a className="note-row" href="/articles/contact-security/">
            <span className="muted">2026.11.26 / Backend</span>
            <h3>問い合わせフォームの入力をどう守るか</h3>
            <span className="tag">実装メモ</span>
          </a>
        </div>
      </section>
      <section id="about" className="section shell about">
        <div>
          <p className="eyebrow">ABOUT THIS SPACE</p>
          <h2>
            成果物と一緒に、
            <br />
            考えたことを。
          </h2>
        </div>
        <div>
          <p>
            Peiの制作記録です。動くものをつくることに加えて、技術を選んだ理由や、実装で工夫した点を言葉にして残しています。
          </p>
          <p className="muted">
            このサイトでは、フロントエンドからAPI・データ保存まで、ひとつの制作物を通して紹介します。
          </p>
          <div className="tags">
            <span>TypeScript</span>
            <span>React</span>
            <span>Cloudflare</span>
          </div>
          {site.github && (
            <a className="text-link" href={site.github}>
              GitHubでコードを見る
            </a>
          )}
        </div>
      </section>
      <section className="contact-banner shell">
        <p className="eyebrow">LET’S TALK</p>
        <h2>お話ししませんか。</h2>
        <p>制作物へのご質問や、ご相談はこちらから。</p>
        <a className="button button-primary" href="/contact/">
          お問い合わせ
        </a>
      </section>
    </>
  );
}
