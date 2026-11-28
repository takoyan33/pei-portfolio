import BlogBrowser from "../../src/components/BlogBrowser" with {
  island: "load",
};
import initial from "../../src/data/zenn.json";
export default function Blog() {
  return (
    <section className="shell section collection-page">
      <nav className="breadcrumb" aria-label="パンくず">
        <a href="/">トップ</a>
        <span aria-current="page">ブログ</span>
      </nav>
      <p className="eyebrow">考えたこと、試したこと</p>
      <h1>ブログ</h1>
      <p className="lead">
        Zennで公開している技術記事です。日々の学びと、実装の記録を残しています。
      </p>
      <BlogBrowser initial={initial} />
    </section>
  );
}
