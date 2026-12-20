INSERT OR IGNORE INTO portfolios
  (id, title, date, summary, tags, responsibilities, thumbnail, format, body, published)
VALUES (
  '9', '新ポートフォリオサイト', '2026-11-26',
  '制作実績、プロフィール、技術記事を紹介するポートフォリオサイトです。',
  '["Void","React","TypeScript","Hono","Cloudflare Workers","D1"]',
  '["設計","フロントエンド","バックエンド","運用"]',
  '{"src":"/images/portfolio/new-portfolio.svg","alt":"新ポートフォリオサイトの画面イメージ","width":1200,"height":630}',
  'markdown',
  '## 使用技術

Void、React、TypeScript、Hono、Cloudflare Workers、D1

## 担当範囲

画面とAPIの設計、実装、Cloudflareへの公開と運用。

## 設計判断

Voidで静的ページを生成し、操作が必要な箇所にReactを使用。HonoのAPIからD1の公開データを取得する構成にしました。

## 成果

制作実績、プロフィール、Zennの記事、スキル、お問い合わせの画面を公開しました。

![新ポートフォリオサイトの画面イメージ](/images/portfolio/new-portfolio.svg)

## 公開サイト

[新ポートフォリオサイト](https://pei-portflolio.harrier2070.workers.dev/)
', 1
);
