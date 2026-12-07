# Void + Reactの実装ルール

対象: `portfolio-fe/pages/` と `portfolio-fe/src/`。[FE規約](../../portfolio-fe/CONTRIBUTING.md)も参照する。

- ページはVoidの`pages/`に配置する。操作が必要な部分だけReact Islandとして読み込む。
- Zenn記事はビルド時の同期データ、制作実績とプロフィールは既存の公開APIを使う。クライアントに本番URLを直書きしない。
- APIの取得中・空・失敗を区別し、再試行が可能なら操作を用意する。
- フォームの検証はFEとBEで整合させる。保存と信頼できる検証はBEが担当する。
- CSSは既存のスタイルとトークンを確認する。Next.jsのServer Actions、`next/image`、App Routerの規則を持ち込まない。
- 共通UIの独立した状態はStorybookで確認する。Voidランタイムが必要な画面全体を無理にストーリー化しない。
