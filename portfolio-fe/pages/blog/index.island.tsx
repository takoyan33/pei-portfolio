// 記事一覧ページ。Zenn記事の同期済みJSONを初期値としてBlogBrowserに渡す。
import BlogBrowser from "../../src/components/BlogBrowser" with {
  island: "load",
};
import initial from "../../src/data/zenn.json";
export default function Blog() {
  return (
    <section className="shell section collection-page">
      <nav className="breadcrumb" aria-label="パンくず">
        <a href="/">トップ</a>
        <span className="breadcrumb-arrow" aria-hidden="true">
          &gt;
        </span>
        <span aria-current="page">記事</span>
      </nav>
      <p className="eyebrow">考えたこと、試したこと</p>
      <h1>記事</h1>
      <p className="lead">
        Zennで公開している技術記事です。日々の学びと、実装の記録を残しています。
      </p>
      <BlogBrowser initial={initial} />
      <section className="blog-notes-link" aria-labelledby="notes-heading">
        <h2 id="notes-heading">実装のノート</h2>
        <p>
          このサイト自体の設計メモは
          <a className="text-link" href="/articles/">
            実装のノート
          </a>
          にまとめています。
        </p>
      </section>
    </section>
  );
}
