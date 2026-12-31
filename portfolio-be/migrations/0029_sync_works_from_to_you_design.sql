-- 制作実績9（新ポートフォリオサイト）と3（To You Design）を
-- 旧ポートフォリオ（to-you-design）側の情報を正として更新する。
-- 画像パスはpei側に実在するファイルへ読み替えた。
-- 構成図 architecture.png はpei側にないため、取得してWebP埋め込みSVG
-- portfolio_architecture3.svg としてFEアセットに追加した。
UPDATE portfolios SET
  title = '新ポートフォリオサイト',
  tags = '["Void", "React", "TypeScript", "Hono", "Cloudflare Workers", "D1"]',
  body = '## 概要

制作実績、プロフィール、技術記事を紹介するポートフォリオサイトです。

背景として、前回のポートフォリオはアーキテクチャが分散していたため問題がありました。例えばRenderだとコールドスタートのため、表示が遅くなったり、ビルドがうまくいかない時がありました。そのため、利用技術を一新し、Cloudflareに最適なアーキテクチャに作り直しました。デザインは前回のデザインを踏襲し、ブラッシュアップしています。

ページは以下の通りです。

- トップ
- About（プロフィール・経歴・職歴・資格）
- 制作実績一覧と詳細
- スキル
- ブログ（Zenn記事）
- お問い合わせ

![Zennの同期からVoidの静的生成、CloudflareのFE、Hono APIとD1への構成図](/images/portfolio/pei-architecture.svg)

## 使用技術

- Void
- React
- TypeScript
- Hono
- Cloudflare Workers
- D1

## 担当範囲

画面とAPIの設計、実装、Cloudflareへの公開と運用。

## 設計判断

Voidで静的ページを生成し、操作が必要な箇所にReactを使用。HonoのAPIからD1の公開データを取得する構成にしました。

## 成果

制作実績、プロフィール、Zennの記事、スキル27件、お問い合わせを公開しました。
旧ポートフォリオと比べ、トップページのLCPはPCで30.8%、SPで58.9%改善しました。
全16ページでもLCPはPCで5.3%、SPで7.8%速くなり、表示開始までの速さが向上しました。
TTFBは全ページで約43〜44%短縮し、転送量も38.6%削減しました。
セキュリティヘッダー、コントラスト、タップ領域など、安全性と使いやすさも改善しました。
mainへのマージでCIからCloudflareへ自動デプロイできる運用にしました。

## 旧ポートフォリオとの比較

- 表示速度：本番実測でトップページのLCPがPCで30.8%、SPで58.9%速くなり、転送量も38.6%少なくなりました。
- 構成と運用：Cloudflare WorkersとD1に一本化し、mainへのマージで自動デプロイできるため、外部DBや別ホスティングとの連携が不要になりました。
- セキュリティ：公開GatewayにDB Bindingを持たせず内部Worker経由で接続する権限分離に加え、管理APIの認証・セッション失効・監査ログ、Turnstile、セキュリティヘッダーを備えています。
- アクセシビリティとUX：文字色のコントラスト改善、タップ領域44px化、現在ページを示すaria-current、ページ別title・OGPなど、全画面の使いやすさを整えました。

## 画面イメージ

![新ポートフォリオサイトのトップページ](/images/portfolio/new-portfolio.svg)

![新ポートフォリオサイトの制作実績一覧ページ](/images/portfolio/pei-portfolio-works.png)

![新ポートフォリオサイトのSkillページ](/images/portfolio/pei-portfolio-skill.png)

## 公開サイト

[公開サイトを見る](https://pei-portflolio.harrier2070.workers.dev/)
'
WHERE id = '9';

UPDATE portfolios SET
  title = 'To You Design(ポートフォリオサイト)',
  tags = '["React", "Next.js", "Ruby"]',
  body = '## 概要

制作実績、プロフィール、技術記事を紹介するポートフォリオサイトです。企業の採用担当者などに、自分の経歴やこれまでの活動をアピールし、アウトプットするために制作しました。デザインは、青を基調としたシンプルでスタイリッシュな見た目を目指しました。自分についての経歴や経験を振り返るために、ポートフォリオサイトとして、FEがNext.jsとBEがRuby on Railsで制作しました。

### About

内容としては

- 経歴、職歴紹介
- ポートフォリオ紹介
- ブログ表示
- 認証機能（DBの値を変更）

があります。

![About](/images/portfolio/portfolio_about3-v2.svg)

## 使用技術

- Next.js
- React
- TypeScript
- Ruby on Rails
- PostgreSQL（Neon）
- Vercel
- Render

## 担当範囲

画面とAPIの設計、実装、公開と運用。

## 設計判断

Next.jsのRoute HandlerをBFFとしてRails APIへプロキシし、データはNeonのPostgreSQLで管理する構成にしました。制作実績やスキルなどのコンテンツは管理画面から更新でき、公開ページに反映されます。Zennの記事も連携して表示しています。

![Next.jsのBFFからRails API、NeonのPostgreSQLへの構成図](/images/portfolio/portfolio_architecture3.svg)

## 意識した点

1つ目は、CSS設計やデザインを意識し、画面仕様やデザインなどを整理し、レスポンシブで綺麗にコーディングしている点です。
2つ目は、App Routerで実装し、読み込みを早めるため、Server Componentを利用しながら実装している点です。
3つ目は、Ruby on RailsでバックエンドのAPIを作っており、コスト削減のため、AWSではなく、Neon + Renderの構成で構築している点です。
4つ目は、サイト改善に役立てるため、Google アナリティクスやClarityを導入しており、ログも設定している点です。

![ポートフォリオサイトのトップページ](/images/portfolio/portfolio_function3-v2.svg)

![ポートフォリオサイトのアピールポイント](/images/portfolio/portfolio_appeal3.png)

- [画面仕様書](https://github.com/takoyan33/nextjs-portfolio/tree/main/docs/frontend)
- [画面遷移図、アーキテクチャ図](https://miro.com/app/board/uXjVHIkuQME=/?share_link_id=612941383020)
- [ER図](https://github.com/takoyan33/next-portfolio-backend-posgre/blob/main/docs/er_diagram.md)
- [テーブル定義書](https://github.com/takoyan33/next-portfolio-backend-posgre/blob/main/docs/table.md)
- [API設計書](https://github.com/takoyan33/nextjs-portfolio/blob/main/docs/api.md)

## 成果

制作実績、プロフィール、スキル、資格、技術記事、お問い合わせを公開しました。
トップページには3Dモデルを表示し、スキルはアコーディオンで経験年数とレベルを確認できる形にしました。
書き込みAPIの認証必須化やログインのレート制限など、セキュリティ面の改善も行いました。
実際に企業様からお問い合わせいただくことができました。

## 公開サイト

[公開サイトを見る](https://to-you-design.vercel.app/)
'
WHERE id = '3';
