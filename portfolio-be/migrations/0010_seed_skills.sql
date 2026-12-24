-- 提供された旧ポートフォリオのスキル24件を現行D1へ移行する。再適用しても重複しない。
INSERT OR IGNORE INTO skills
  (id, category, name, rating, description, icon, sort_order, published)
VALUES
  ('front-1', 'front', 'HTML', 4, '経験年数：4年
ホームページ制作などで長年利用。セマンティックなマークアップを意識している。', 'front/html5.svg', 1, 1),
  ('front-2', 'front', 'CSS(SCSS)', 4, '経験年数：4年
ホームページ制作などで長年利用。BEMなどを意識して実装', 'front/css3.svg', 2, 1),
  ('front-3', 'front', 'JavaScript', 3, '経験年数：4年
ホームページでのアニメーション(jQuery)利用やReactなどで使用', 'front/javascript.svg', 3, 1),
  ('front-4', 'front', 'TypeScript', 4, '経験年数：3年
主にシステム開発でReactやVue.jsなどで使用', 'front/typescript.svg', 4, 1),
  ('front-5', 'front', 'React/Next.js', 4, '経験年数：3年
システム開発のフロント実装で利用。一番好きな技術で、App Routerで利用 v13~v16まで利用', 'front/react.svg', 5, 1),
  ('front-6', 'front', 'Vue.js/Nuxt.js', 2, '経験年数：2年
システム開発のフロント実装で利用。Nuxt3を用いたwebサイトの実務経験有り', 'front/vuejs.svg', 6, 1),
  ('front-7', 'front', 'WordPress', 3, '経験年数：3年
ホームページ制作などで使用。ブログ機能やACFやカスタムフィールドなども実装可能。WordPressAPIの実装経験有り', 'front/wordpress.svg', 7, 1),
  ('back-1', 'back', 'Firebase', 4, '経験年数：3年
NoSQLデータベースの設計・実装、認証(firebase authentication)やHostingでのデプロイの経験も有り', 'back/firebase.svg', 1, 1),
  ('back-2', 'back', 'Ruby', 3, '経験年数：2年
Ruby on Railsを用いたRESTful API開発やRSpecでのテスト実装などを個人開発で利用', 'back/ruby.svg', 2, 1),
  ('back-3', 'back', 'PHP', 2, '経験年数：半年
Laravelを用いてRESTful API開発で利用', 'back/php.svg', 3, 1),
  ('back-5', 'back', 'Prisma', 3, '経験年数：半年
個人開発のDBとして利用', 'back/prisma.svg', 4, 1),
  ('back-4', 'back', 'Hono', 2, '経験年数: 3ヶ月
個人開発で利用し、APIを作成', 'back/hono.svg', 5, 1),
  ('back-6', 'back', 'Neon', 3, '経験年数：半年
個人開発のPostgreSQLのDBとして活用', 'back/neon.svg', 6, 1),
  ('infra-1', 'infra', 'AWS', 4, '経験年数：3年
S3、CloudFrontを用いて、フロント側の公開やCognitoでの認証実装や
ECS, ECRでシステム環境構築を使用', 'infra/aws.svg', 1, 1),
  ('infra-2', 'infra', 'Vercel', 4, '経験年数：3年
ReactやVue.jsのデプロイで利用', 'infra/vercel.svg', 2, 1),
  ('infra-3', 'infra', 'Render', 4, '経験年数：3年
Ruby on Railsのデプロイで利用', 'infra/server.svg', 3, 1),
  ('infra-4', 'infra', 'Cloudflare', 2, '経験年数：1ヶ月
Next.js環境のデプロイで利用', 'infra/cloudflare.svg', 4, 1),
  ('other-1', 'other', 'Figma', 3, '経験年数：2年
デザイン設計やコーディングなどで個人開発や業務でも使用', 'other/figma.svg', 1, 1),
  ('other-2', 'other', 'Github', 3, '経験年数：3年
個人開発や仕事でのソース管理で利用', 'other/github.svg', 2, 1),
  ('other-3', 'other', 'Adobe', 3, '経験年数：1年半
PhotoShop/Illustratorなどをデザイン制作などで使用', 'other/adobe.svg', 3, 1),
  ('other-4', 'other', 'Bitbucket', 2, '経験年数：1年半
仕事でのGitを用いたバージョン管理で利用', 'other/bitbucket.svg', 4, 1),
  ('other-5', 'other', 'Docker', 2, '経験年数：2年
コンテナ技術を活用した開発環境の構築を個人開発や業務などで経験有り', 'other/docker.svg', 5, 1),
  ('other-7', 'other', 'Cursor', 3, '経験年数：半年
個人開発のエディタとして利用', 'other/cursor.svg', 6, 1),
  ('other-6', 'other', 'Claude Code', 2, '経験年数：半年
業務で利用し、実装やレビューで活用している。', 'other/claude.svg', 7, 1);
