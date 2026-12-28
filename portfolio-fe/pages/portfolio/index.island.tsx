// 制作実績一覧ページ。焼き込み済み公開コンテンツをPortfolioBrowserに渡す。
import publicContent from "virtual:public-content";
import PortfolioBrowser from "../../src/components/PortfolioBrowser" with {
  island: "load",
};
export default function Portfolio() {
  return (
    <section className="shell section collection-page">
      <nav className="breadcrumb" aria-label="パンくず">
        <a href="/">トップ</a>
        <span className="breadcrumb-arrow" aria-hidden="true">
          &gt;
        </span>
        <span aria-current="page">制作実績</span>
      </nav>
      <p className="eyebrow">設計から実装までの記録</p>
      <h1>制作実績</h1>
      <p className="lead">
        課題と設計、実装の記録。つくったものと、その背景にある考えをまとめています。
      </p>
      <PortfolioBrowser items={publicContent.portfolios.items} />
    </section>
  );
}
