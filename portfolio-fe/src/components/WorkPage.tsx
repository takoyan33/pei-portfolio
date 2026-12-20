import entries from "../data/work-seo.json";
import PortfolioArticle from "./PortfolioArticle" with { island: "load" };

export default function WorkPage({ id }: { id: string }) {
  const entry = entries[id as keyof typeof entries];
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
      {entry && (
        <header className="work-page-intro">
          <p className="eyebrow">制作実績</p>
          <h1>{entry.title}</h1>
          <p>{entry.description}</p>
        </header>
      )}
      <PortfolioArticle id={id} />
    </section>
  );
}
