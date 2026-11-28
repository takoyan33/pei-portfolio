import PortfolioArticle from "../../../src/components/PortfolioArticle" with {
  island: "load",
};
export default function Detail() {
  return (
    <section className="shell section collection-page">
      <nav className="breadcrumb" aria-label="パンくず">
        <a href="/">トップ</a>
        <a href="/portfolio/">制作実績</a>
        <span aria-current="page">詳細</span>
      </nav>
      <PortfolioArticle />
    </section>
  );
}
