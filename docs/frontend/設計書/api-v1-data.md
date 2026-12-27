# 公開コンテンツのD1 API移行設計

更新日: 2026-12-08 / 状態: 本番デプロイ済み。制作実績と経歴・職歴・資格の取得を確認済み

参照: [BE API v1設計](../../backend/api-v1-design.md)、[Home設計](home.md)、[制作実績一覧設計](portfolio.md)、[About画面仕様](../画面仕様書/about.md)

## 対象とデータフロー

トップ・About・制作実績一覧/詳細の取得先を公開Hono APIの `/api/v1` に揃える。制作実績、経歴、職歴、資格は旧 `/api` からURLを変更する。プロフィール本文とスキルはFEにあった固定データを取り除き、D1公開データへ切り替える。ブログのZenn連携、問い合わせPOST、サイト名・SNSリンク・プロフィール画像は今回のデータ移行対象外。

```mermaid
flowchart LR
  FE[Void静的ページ + React Island] -->|公開GET /api/v1| GW[Hono Gateway]
  GW -->|Service Binding| IW[非公開Hono Worker]
  IW --> D1[(D1: published=1)]
  FE -. 開発時のみ .-> MSW[MSWの架空データ]
```

| 画面 | API | 表示 |
| --- | --- | --- |
| トップ・制作実績一覧 | `GET /api/v1/portfolios?order=new|old` | カード。トップは最大3件 |
| 制作実績詳細 | `GET /api/v1/portfolios/:id` | Markdownまたはテキスト本文 |
| トップ・About | `GET /api/v1/profiles` | 先頭の公開プロフィール本文、趣味、好きな食べ物 |
| About | `GET /api/v1/histories`、`/jobs`、`/licenses` | 経歴タブ、職歴タブ、資格表 |
| トップのSkill | `GET /api/v1/front_skills`、`/back_skills`、`/infra_skills`、`/other_skills` | 4分類のカードと説明文 |

プロフィール名「Pei（阿部 舜平）」はAPIに項目がないためサイト表示用の固定値とする。資格はAboutの資格表でD1から表示し、トップ・プロフィール概要には固定の資格名を置かない。スキルのアイコンはAPIの相対パスを検証してから既存の画像ホストに連結する。評価は0〜4の整数として検証し、カードの開閉時にはD1の `description` を表示する。

2026-12-08のスキル登録では、提供された旧形式の24件を`0010_seed_skills.sql`でD1へ登録する。`front_skills` 7件、`back_skills` 6件、`infra_skills` 4件、`other_skills` 7件。旧`rank`の★数を`rating`へ、`/images/skill/`で始まる`icon`を相対パスへ変換する。旧IDは分類ごとに重複するため`front-1`など分類接頭辞付きの文字列IDにする。`tag`（経験年数）と`about`（説明文）は改行でつないで`description`へ保存し、カードを開いたときに2行以上の文章として読む。元データの作成・更新日時は現行スキーマにないため移行しない。

2026-12-27に、Neon側（nextjs-portfolio、2026-12-25更新）の現行スキルを正として`0021_sync_skills_from_neon.sql`で27件へ合わせ直す。Atlassian（Other）を追加し、GitHub・Docker・Claude Codeの評価、Figma・GitHub・Cloudflare・Hono・Cursor・Claude Codeの経験年数、Void・Codexの経験年数（半年）とアイコン（`front/voidzero.svg`、`other/openai.svg`）、並び順（BackendはHono→Prisma、OtherはNeonのID順）、説明文を更新する。peiにだけあるスキルはない。FEのフォールバックスナップショット`src/data/public-content.json`も同じ27件に揃える。スキルカードは`description`先頭の「経験年数：◯年」行を分離し、閉じた状態でも名前・評価の下に経験年数を表示する。開いたときの説明文からはその行を除き、重複させない。経験年数の行がない場合は従来どおり説明文だけを表示する。

## 状態と操作

- 取得中: コンテンツ領域に読み込み中の文言と `aria-busy` を表示する。
- 0件: 制作実績、プロフィール、経歴、資格、各スキル分類ごとに準備中の文言を表示し、架空データへ自動切替しない。
- 失敗・不正なレスポンス: エラーと再試行ボタンを表示する。スキルは4分類を並列取得し、一部が失敗しても他の分類を表示する。
- 再試行: 同じ公開GETを再実行する。ページ再読み込みや保存処理は伴わない。
- スキルカード: ボタンで個別に開閉し、`aria-expanded` と `＋/−` を更新する。同時に開くカードは1枚だけ。閉じたときは説明文を隠し、開いたときは経験年数と説明文をカード内の下段に改行して表示する。同じ行の閉じたカードは開いたカードの高さへ伸ばさない。長い英字もカードからはみ出さない。
- 開発時のMSW: `VITE_ENABLE_MSW=true` の場合に限り、同じ `/api/v1` パスへ架空データを返す。通常モードは `VITE_API_BASE_URL` のHono APIへ接続する。

公開画面は認証トークンを送らず、管理用HTTPルートには接続しない。FEはValibotで受信データを検証し、プロフィール本文はHTMLとして解釈せずテキストで描画する。制作実績Markdownは既存の安全なレンダリング設定を維持する。

## 公開順と確認

2026-12-08にD1の `0007_content_read.sql` と `0008_admin_auth.sql` を適用し、FE・BEをデプロイした。制作実績1件、経歴3件、職歴6件、資格8件の公開GETと画面表示を確認した。新設の`profiles`・`skills`は移行直後に0件だった。本人から提供済みの紹介文・趣味・好きな食べ物を`0009_public_profile.sql`で、今回提供されたスキル24件を`0010_seed_skills.sql`で登録した。トップでスキルカードを開閉し、経験年数と説明文の表示を確認した。`samples/v1-public.sql` は**ローカル専用**で、本番へ投入しない。

320px・375px・768px・1024px・1440pxで、カード、プロフィール本文、読み込み・空・エラー状態、スキル開閉時の横溢れを確認する。キーボードでスキルの開閉と再試行を操作できることを確認する。

## スキル取得と画像配信

- トップは `GET /api/v1/skills` で公開スキルを一括取得し、FEで4分類に分ける。分類別の既存APIも利用できる。
- プロフィールの公開レスポンスは同一タブで60秒間再利用する。取得失敗時は保存しない。
- プロフィール画像、SNSロゴ、スキルアイコン、作品画像はFEの `public/images/` から配信する。
- メニューとスキル説明の表示に短いアニメーションを使用する。動きを抑えるOS設定では無効にする。

## 公開情報の静的生成

- トップ、プロフィール、制作実績一覧の公開情報はビルド時に取得し、HTMLへ出力する。スキル、経歴、職歴、資格も初期HTMLに含める。
- API取得に失敗した場合は `src/data/public-content.json` の公開スナップショットを使用する。内容の反映には再ビルドとデプロイが必要。
- 作品詳細は `virtual:work-content`、一覧とプロフィールは `virtual:public-content` から生成する。並び替え、タブ、スキルの開閉、メニュー、問い合わせフォームはブラウザーで操作する。
- Zennの記事は既存のビルド用スナップショットを使用する。
