# コンテンツ更新・運用手順

制作実績・スキル・プロフィール等の更新方法を、対象ごとに引けるようにまとめたものです。開発寄りの手順（MSW、画像生成の詳細）は[コンテンツ開発手順](../frontend/content-development.md)にあります。

## 大原則：表示はビルド時焼き込み

FEはビルド時に公開APIを取得して静的コンテンツへ焼き込みます。そのため、D1のデータを更新しても、**FEを再デプロイしないと画面表示は切り替わりません**。更新のたびに次の順序を守ってください。

1. データを更新する（migration適用、または管理API経由）
2. 公開APIで新しい値が返ることを確認する
3. FEを再デプロイする
4. 公開サイトの実表示を確認する

## 更新対象×手順

| 対象 | 正の置き場所 | 更新方法 | FE再デプロイ |
| --- | --- | --- | --- |
| 制作実績（本文・タイトル等） | D1 `portfolios` | 新規migration、または管理APIのPATCH | 必要 |
| スキル | Neon側が正（同期先がD1 `skills`） | Neonを直してから同期migrationを作成 | 必要 |
| プロフィール（趣味等） | D1 `profiles` | 新規migration | 必要 |
| 経歴・職歴・資格 | D1 `profile_entries` | 新規migration | 必要 |
| Zenn記事一覧 | `portfolio-fe/src/data/zenn.json` | `sync:zenn` を実行してコミット・マージ | マージで自動 |
| 画像 | `portfolio-fe/public/images/` | ファイル追加＋WebP対応表の更新 | マージで自動 |
| 表示名・固定文言 | FEコード | コード修正PR | マージで自動 |

## migrationで更新する場合

- 適用済みmigrationは書き換えず、必ず新しい番号のmigrationを追加する
- FE側のスナップショットJSON（`public-content.json`、`work-content.json` 等）も同じ内容に同期する
- マージ後、本番D1へmigrationを適用する（自動デプロイでは適用されない）。手順は[デプロイ手順](deploy.md)
- 適用後にFEを再デプロイし、公開APIと実表示の両方を確認する

## 管理APIで更新する場合

- 管理APIが本番で有効な場合のみ使えます。無効な間は503「管理APIは準備中です。」が返ります
- 更新後もFE表示の切り替えには再デプロイが必要です（焼き込みのため）
- どちらを正の更新経路にするか決め、migrationと管理APIで二重に更新しないこと

## スキル更新の注意

- スキルの正はNeon側です。D1側だけ直すと次回同期で戻ります
- 説明文の1行目は「経験年数：◯年」形式にすると、カードに経験年数が常時表示されます
- アイコンを追加したら `portfolio-fe/public/images/skill/` 配下にSVGを置き、パスを合わせる

## 反映確認

1. 公開API：`GET /api/v1/portfolios/<id>`、`/api/v1/skills`、`/api/v1/profiles/pei`
2. 公開サイト：トップ、制作実績詳細、AboutをPC・SP両方で確認
3. 旧表示のままなら、[トラブルシューティング](troubleshooting.md)の「APIは新しいのに画面が旧データ」を参照
