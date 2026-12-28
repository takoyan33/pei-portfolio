// トップページ。プロフィール・制作実績・スキルはビルド時に焼き込まれた
// virtual:public-content を使い、操作のある部品だけislandとして読み込む。
import publicContent from "virtual:public-content";
import BlogBrowser from "../src/components/BlogBrowser" with { island: "load" };
import OptimizedImage from "../src/components/OptimizedImage";
import PortfolioBrowser from "../src/components/PortfolioBrowser" with {
  island: "load",
};
import ProfileIntro from "../src/components/ProfileIntro";
import SkillGrid from "../src/components/SkillGrid" with { island: "load" };
import SocialLinks from "../src/components/SocialLinks";
import initial from "../src/data/zenn.json";
export default function Home() {
  return (
    <>
      <section className="hero shell">
        <div className="eyebrow">阿部 舜平 / デザインと開発</div>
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
          <div className="hero-cta">
            <a className="button button-primary" href="#work">
              制作したものを見る
            </a>
            <a className="button button-outline" href="/contact/">
              お問い合わせ
            </a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-orbit" />
          <div className="art-plane plane-one" />
          <div className="art-plane plane-two" />
          <div className="art-plane plane-three" />
          <span className="art-caption">画面・仕組み・使い心地</span>
        </div>
      </section>
      <section id="about" className="section shell about">
        <div className="about-profile-image">
          <OptimizedImage
            src="/images/myphoto.png"
            alt="阿部 舜平のプロフィール画像"
            width="400"
            height="400"
            loading="lazy"
            sizes="(max-width: 600px) 220px, 260px"
          />
        </div>
        <div className="about-profile-copy">
          <p className="eyebrow">About</p>
          <ProfileIntro
            variant="home"
            profile={publicContent.profiles.items[0]}
          />
          <a className="text-link" href="/about/">
            詳しいプロフィール
          </a>
          <SocialLinks />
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
        <PortfolioBrowser compact items={publicContent.portfolios.items} />
      </section>
      <section className="notes-section">
        <div className="shell section home-content-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">技術記事</p>
              <h2>Zennの記事</h2>
            </div>
            <a className="text-link" href="/blog/">
              記事一覧
            </a>
          </div>
          <BlogBrowser initial={initial} compact />
        </div>
      </section>
      <section className="section shell skill-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">技術スタック</p>
            <h2>Skill</h2>
          </div>
        </div>
        <SkillGrid skills={publicContent.skills.items} />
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
