import BlogBrowser from "../src/components/BlogBrowser" with { island: "load" };
import PortfolioBrowser from "../src/components/PortfolioBrowser" with {
  island: "load",
};
import SkillGrid from "../src/components/SkillGrid" with { island: "load" };
import initial from "../src/data/zenn.json";
import { profile } from "../src/lib/profile";
import { site } from "../src/lib/site";
export default function Home() {
  return (
    <>
      <section className="hero shell">
        <div className="eyebrow">PEI / デザインと開発</div>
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
          <span className="art-caption">画面・仕組み・使い心地</span>
        </div>
      </section>
      <section id="work" className="section shell home-content-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">制作実績</p>
            <h2>制作したもの</h2>
          </div>
          <a className="text-link" href="/portfolio/">
            制作実績一覧を見る
          </a>
        </div>
        <PortfolioBrowser compact />
      </section>
      <section className="notes-section">
        <div className="shell section home-content-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">技術記事</p>
              <h2>Zennの記事</h2>
            </div>
            <a className="text-link" href="/blog">
              記事一覧
            </a>
          </div>
          <BlogBrowser initial={initial} compact />
        </div>
      </section>
      <section id="about" className="section shell about">
        <div className="about-profile-image">
          <img
            src="https://to-you-design.vercel.app/images/myphoto.png"
            alt="Peiのプロフィール画像"
            loading="lazy"
          />
        </div>
        <div className="about-profile-copy">
          <p className="eyebrow">About</p>
          <h2>
            成果物と一緒に、
            <br />
            考えたことを。
          </h2>
          <h3>{profile.name.replace("（阿部 舜平）", "")}</h3>
          <p>{profile.introduction}</p>
          <p className="muted">{profile.description}</p>
          <p className="muted">{profile.philosophy}</p>
          <p className="muted">
            趣味: {profile.hobby} / 資格: {profile.license}
          </p>
          <a className="text-link" href="/about/">
            詳しいプロフィール
          </a>
          <div className="tags">
            <span>TypeScript</span>
            <span>React</span>
            <span>Cloudflare</span>
          </div>
          <nav className="social-links" aria-label="SNSリンク">
            {site.github && (
              <a href={site.github}>
                <img
                  src="https://to-you-design.vercel.app/images/github-logo.png"
                  alt=""
                  width="20"
                  height="20"
                  loading="lazy"
                />
                GitHub
              </a>
            )}
            <a href={site.qiita}>
              <img
                src="https://to-you-design.vercel.app/images/qiita-logo.png"
                alt=""
                width="20"
                height="20"
                loading="lazy"
              />
              Qiita
            </a>
            <a href={site.zenn}>
              <img
                src="https://to-you-design.vercel.app/images/logo-only.svg"
                alt=""
                width="20"
                height="20"
                loading="lazy"
              />
              Zenn
            </a>
          </nav>
        </div>
      </section>
      <section className="section shell skill-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">技術スタック</p>
            <h2>Skill</h2>
          </div>
        </div>
        <SkillGrid />
      </section>
      <section className="contact-banner shell">
        <p className="eyebrow">お問い合わせ</p>
        <h2>お話ししませんか。</h2>
        <p>制作物へのご質問や、ご相談はこちらから。</p>
        <a className="button button-primary" href="/contact/">
          お問い合わせ
        </a>
      </section>
    </>
  );
}
