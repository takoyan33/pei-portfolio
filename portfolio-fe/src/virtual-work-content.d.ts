// ビルド時に生成される仮想モジュールの型宣言（実体はwork-content-pluginが返す）。
declare module "virtual:work-content" {
  const content: Record<string, import("./lib/content").PortfolioDetail>;
  export default content;
}
