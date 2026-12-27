-- スキル27件をNeon側（nextjs-portfolio、2026-12-25更新）の現行値へ合わせ直す。
-- Atlassianを追加し、評価・経験年数・説明文・アイコン・並び順を更新する。再適用しても同じ結果になる。
INSERT INTO skills
  (id, category, name, rating, description, icon, sort_order, published)
VALUES
  ('front-1', 'front', 'HTML', 4, '経験年数：4年
WebサイトやWebアプリケーションの開発で使用。セマンティックHTMLを意識し、アクセシビリティと保守性を考慮したマークアップを行う。', 'front/html5.svg', 1, 1),
  ('front-2', 'front', 'CSS(SCSS)', 4, '経験年数：4年
WebサイトやWebアプリケーションのスタイリングで使用。SCSSやBEMを活用し、再利用性と保守性を意識したCSS設計・実装を行う。', 'front/css3.svg', 2, 1),
  ('front-3', 'front', 'JavaScript', 3, '経験年数：4年
ホームページでのアニメーション(jQuery)利用やReactなどで使用', 'front/javascript.svg', 3, 1),
  ('front-4', 'front', 'TypeScript', 4, '経験年数：3年
React・Next.js・Vue.jsを用いたWebシステム開発で使用。型定義を活用し、型安全性と保守性を意識した実装を行う。', 'front/typescript.svg', 4, 1),
  ('front-5', 'front', 'React/Next.js', 4, '経験年数：3年
Webシステムのフロントエンド開発で使用。Next.jsではApp Routerを中心に、v13〜v16までの開発経験があり、コンポーネント設計やAPI連携などを実装。', 'front/react.svg', 5, 1),
  ('front-6', 'front', 'Vue.js/Nuxt.js', 2, '経験年数：2年
WebシステムやWebサイトのフロントエンド開発で使用。Nuxt 3を用いたWebサイトの保守・改修などの実務経験あり。', 'front/vuejs.svg', 6, 1),
  ('front-7', 'front', 'WordPress', 3, '経験年数：3年
企業サイトやWebサイトの構築・改修で使用。カスタム投稿タイプやACFを活用したCMS構築、カスタムフィールドの実装、WordPress REST APIとの連携経験あり。', 'front/wordpress.svg', 7, 1),
  ('front-void', 'front', 'Void', 2, '経験年数：半年
ポートフォリオ開発のFEで利用', 'front/voidzero.svg', 8, 1),
  ('back-1', 'back', 'Firebase', 4, '経験年数：3年
NoSQLデータベースの設計・実装に使用。Firebase Authenticationによる認証機能の実装や、Firebase Hostingを利用したWebアプリケーションのデプロイ経験あり。', 'back/firebase.svg', 1, 1),
  ('back-2', 'back', 'Ruby', 3, '経験年数：2年
Ruby on Railsを用いたRESTful APIの開発や、RSpecによるテスト実装などを個人開発で経験。', 'back/ruby.svg', 2, 1),
  ('back-3', 'back', 'PHP', 2, '経験年数：半年
Laravelを用いたRESTful APIの開発を経験。APIの設計・実装を通じてバックエンド開発の基礎を習得。', 'back/php.svg', 3, 1),
  ('back-4', 'back', 'Hono', 2, '経験年数：半年
個人開発で使用。Honoを用いたAPIの設計・実装を経験。', 'back/hono.svg', 4, 1),
  ('back-5', 'back', 'Prisma', 3, '経験年数：半年
個人開発でORMとして使用。スキーマ定義やデータベース操作を通じて、データモデルの管理やデータアクセス層の実装を経験。', 'back/prisma.svg', 5, 1),
  ('back-6', 'back', 'Neon', 3, '経験年数：半年
個人開発でPostgreSQLのマネージドデータベースとして使用。データベースの構築・接続設定やアプリケーションとの連携を経験。', 'back/neon.svg', 6, 1),
  ('infra-1', 'infra', 'AWS', 4, '経験年数：3年
S3・CloudFrontを利用したWebサイトの公開や、Cognitoによる認証機能の実装を経験。ECS・ECRを用いたコンテナ環境の構築や、Lambdaを利用したサーバーレスアプリケーションの実装など、AWSを活用したシステム開発を経験。', 'infra/aws.svg', 1, 1),
  ('infra-2', 'infra', 'Vercel', 4, '経験年数：3年
React・Next.js・Vue.jsを用いたWebアプリケーションのデプロイや公開環境の構築に使用。', 'infra/vercel.svg', 2, 1),
  ('infra-3', 'infra', 'Render', 4, '経験年数：3年
Ruby on Railsを用いたWebアプリケーションのデプロイや、公開環境の構築に使用。', 'infra/server.svg', 3, 1),
  ('infra-4', 'infra', 'Cloudflare', 2, '経験年数：1年
Cloudflare Workersを利用したサーバーレスAPIの実装や、D1を用いたデータベース構築など、Next.jsを中心としたWebアプリケーションの開発・デプロイで使用。', 'infra/cloudflare.svg', 4, 1),
  ('other-1', 'other', 'Figma', 3, '経験年数：3年
個人開発や業務でUIデザインの作成・確認に使用。Figma MCPを活用し、デザイン情報の取得や実装への連携を通じて、開発効率の向上にも取り組んでいる。', 'other/figma.svg', 1, 1),
  ('other-2', 'other', 'GitHub', 4, '経験年数：4年
個人開発や業務でのソースコード管理に使用。Gitを用いたブランチ管理やコミット、プルリクエストによるコードレビューなどを経験。', 'other/github.svg', 2, 1),
  ('other-6', 'other', 'Claude Code', 3, '経験年数：1年
業務での開発支援に使用。コードの実装やレビューに活用するほか、Skillsの作成・調整を通じて、開発ワークフローの効率化に取り組んでいる。', 'other/claude.svg', 3, 1),
  ('other-5', 'other', 'Docker', 3, '経験年数：2年
Dockerを利用したコンテナベースの開発環境構築を経験。個人開発や業務で、アプリケーションの実行環境の構築・管理に使用。', 'other/docker.svg', 4, 1),
  ('other-atlassian', 'other', 'Atlassian', 2, '経験年数：2年
業務でJira・Confluenceを使用。Jiraによるタスク・進捗管理や、Confluenceを利用したドキュメント・ナレッジ管理を経験。', 'other/atlassian.svg', 5, 1),
  ('other-codex', 'other', 'Codex', 2, '経験年数：半年
個人契約で利用。ポートフォリオ開発において、AIエージェントによるコードの実装や修正、開発作業の効率化に活用。', 'other/openai.svg', 6, 1),
  ('other-7', 'other', 'Cursor', 3, '経験年数：半年
個人開発におけるメインエディタとして使用。AIによるコード補完や編集支援を活用した開発を経験。', 'other/cursor.svg', 7, 1),
  ('other-3', 'other', 'Adobe', 3, '経験年数：1年半
Photoshop・Illustratorを用いた画像編集やWebデザイン素材の制作などで使用。', 'other/adobe.svg', 8, 1),
  ('other-4', 'other', 'Bitbucket', 2, '経験年数：1年半
業務でのソースコード管理に使用。Gitを用いたブランチ管理やチームでの開発運用を経験。', 'other/bitbucket.svg', 9, 1)
ON CONFLICT(id) DO UPDATE SET
  category = excluded.category,
  name = excluded.name,
  rating = excluded.rating,
  description = excluded.description,
  icon = excluded.icon,
  sort_order = excluded.sort_order,
  published = excluded.published;
