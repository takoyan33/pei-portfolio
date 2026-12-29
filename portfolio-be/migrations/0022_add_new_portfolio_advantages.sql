-- 制作実績「新ポートフォリオサイト」の成果に、旧ポートフォリオとの比較を追加する。
UPDATE portfolios
SET body = '## 使用技術

Void、React、TypeScript、Hono、Cloudflare Workers、D1
問い合わせのボット対策にTurnstile、画面確認にMSW、テストにVitest、CI／自動デプロイにGitHub Actionsを使用しています。

## 担当範囲

画面とAPIの設計、実装、Cloudflareへの公開と運用。
要件整理から画面・API・DB設計、実装、テスト、公開後の運用ドキュメント整備と脆弱性対応までを担当しました。

## 設計判断

Voidで静的ページを生成し、操作が必要な箇所にReactを使用。HonoのAPIからD1の公開データを取得する構成にしました。
公開GatewayにはDB Bindingを持たせず、公開URLのない内部Worker経由でD1に接続することで権限を分離しました。問い合わせは保存完了後に成功を返し、再送時の二重保存を防いでいます。

## 成果

制作実績、プロフィール、Zennの記事、スキル、お問い合わせの画面を公開しました。
公開スキルは4分類24件を登録し、カードの開閉で経験年数と説明を表示します。mainへのマージでCIからCloudflareへの自動デプロイまで行える運用にしました。

### 旧ポートフォリオとの比較

- 表示速度：本番実測でトップページのLCPがPCで30.8%、SPで58.9%速くなり、転送量も38.6%少なくなりました。
- 構成と運用：Cloudflare WorkersとD1に一本化し、mainへのマージで自動デプロイできるため、外部DBや別ホスティングとの連携が不要になりました。
- セキュリティ：公開GatewayにDB Bindingを持たせず内部Worker経由で接続する権限分離に加え、管理APIの本番無効化、Turnstile、セキュリティヘッダーを備えています。
- アクセシビリティとUX：文字色のコントラスト改善、タップ領域44px化、現在ページを示すaria-current、ページ別title・OGPなど、全画面の使いやすさを整えました。

![新ポートフォリオサイトのトップページ](/images/portfolio/new-portfolio.svg)

## 公開サイト

[新ポートフォリオサイト](https://pei-portflolio.harrier2070.workers.dev/)
'
WHERE id = '9';
