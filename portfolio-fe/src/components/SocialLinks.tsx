// SNS・外部プロフィールへのリンク一覧。トップとプロフィールで共用する。
// アイコン画像があるものだけ画像を添え、Xは文字リンクにする。
import { site } from "../lib/site";

export default function SocialLinks() {
  return (
    <nav className="social-links" aria-label="SNSリンク">
      {site.github && (
        <a href={site.github}>
          <img
            src="/images/github-logo.png"
            alt=""
            width="20"
            height="20"
            loading="lazy"
          />
          GitHub
        </a>
      )}
      <a href={site.x}>X</a>
      <a href={site.qiita}>
        <img
          src="/images/qiita-logo.png"
          alt=""
          width="20"
          height="20"
          loading="lazy"
        />
        Qiita
      </a>
      <a href={site.zenn}>
        <img
          src="/images/logo-only.svg"
          alt=""
          width="20"
          height="20"
          loading="lazy"
        />
        Zenn
      </a>
    </nav>
  );
}
