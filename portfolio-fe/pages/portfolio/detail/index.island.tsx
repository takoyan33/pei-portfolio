// 静的ページのない制作実績の詳細。?id= を受けてPortfolioArticleがAPIから取得する。
import PortfolioArticle from "../../../src/components/PortfolioArticle" with {
  island: "load",
};
export default function Detail() {
  return (
    <section className="shell section collection-page">
      <nav className="breadcrumb" aria-label="パンくず">
        <a href="/">トップ</a>
        <span className="breadcrumb-arrow" aria-hidden="true">
          &gt;
        </span>
        <a href="/portfolio/">制作実績</a>
        <span className="breadcrumb-arrow" aria-hidden="true">
          &gt;
        </span>
        <span aria-current="page">詳細</span>
      </nav>
      <PortfolioArticle />
    </section>
  );
}
