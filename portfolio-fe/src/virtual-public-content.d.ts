// ビルド時に生成される仮想モジュールの型宣言（実体はwork-content-pluginが返す）。
declare module "virtual:public-content" {
  const content: import("./lib/public-content-types").PublicContent;
  export default content;
}
