import AboutProfile from "../src/components/AboutProfile" with {
  island: "load",
};
import { profile } from "../src/lib/profile";
import { site } from "../src/lib/site";
export default function About() {
  return (
    <section className="shell section collection-page">
      <nav className="breadcrumb" aria-label="パンくず">
        <a href="/">トップ</a>
        <span aria-current="page">プロフィール</span>
      </nav>
      <p className="eyebrow">つくる。その理由も、残す。</p>
      <h1>プロフィール</h1>
      <div className="profile-introduction">
        <h2>{profile.name}</h2>
        <p>{profile.introduction}</p>
        <p className="muted">{profile.description}</p>
        {site.github && (
          <a className="text-link" href={site.github}>
            GitHubでコードを見る
          </a>
        )}
      </div>
      <AboutProfile />
      <div className="profile-cta">
        <h2>制作の背景も、覗いてみてください。</h2>
        <div className="form-actions">
          <a className="button button-primary" href="/portfolio/">
            制作実績を見る
          </a>
          <a className="button button-outline" href="/contact/">
            お問い合わせ
          </a>
        </div>
      </div>
    </section>
  );
}
