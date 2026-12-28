// プロフィールページ。経歴・職歴・資格は焼き込み済み公開コンテンツから表示する。
import publicContent from "virtual:public-content";
import AboutProfile from "../src/components/AboutProfile" with {
  island: "load",
};
import ProfileIntro from "../src/components/ProfileIntro";
export default function About() {
  return (
    <section className="shell section collection-page">
      <nav className="breadcrumb" aria-label="パンくず">
        <a href="/">トップ</a>
        <span className="breadcrumb-arrow" aria-hidden="true">
          &gt;
        </span>
        <span aria-current="page">プロフィール</span>
      </nav>
      <p className="eyebrow">つくる。その理由も、残す。</p>
      <h1>プロフィール</h1>
      <div className="profile-introduction">
        <ProfileIntro
          variant="about"
          profile={publicContent.profiles.items[0]}
        />
      </div>
      <AboutProfile
        history={publicContent.histories.items}
        career={publicContent.jobs.items}
        licenses={publicContent.licenses.items}
      />
    </section>
  );
}
