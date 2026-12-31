# pei-portfolio デプロイ手順書

対象リポジトリ: [takoyan33/pei-portfolio](../../README.md)
最終確認: 2026-12-31（main `243249f`、migration 0029 適用後のFE再デプロイを含む）

この手順書は、リポジトリ内のワークフロー定義と運用ドキュメントを裏付けに、通常デプロイから DB 変更・失敗時対応までを一続きの手順としてまとめたものです。詳細な設計背景は既存ドキュメントを参照してください。

- [cloudflare.md](cloudflare.md) — Cloudflare 構成、通常の再公開、テーブル変更、Secret 変更
- [cloudflare-network-resilience-plan.md](cloudflare-network-resilience-plan.md) — Gateway／内部 Worker 分離、復旧手順、本番反映の順序
- [deployment-2026-12-08.md](deployment-2026-12-08.md) — FE・BE・D1 公開 GET 構成の本番反映記録
- [.github/workflows/ci.yml](../../.github/workflows/ci.yml) / [security.yml](../../.github/workflows/security.yml)

## 1. 概要

### 構成

| 対象 | 公開先 | 役割 |
| --- | --- | --- |
| FE Worker | https://pei-portflolio.harrier2070.workers.dev/ | Void + React の静的ページ枠・Zenn 記事一覧、制作実績・プロフィール表示、問い合わせフォーム |
| 公開 Gateway（BE） | https://api-pei-portflolio.harrier2070.workers.dev/ | 公開 GET の中継、問い合わせ受付（Origin・入力・Turnstile 確認）。DB Binding は持たない |
| 内部 Worker | 公開 URL なし | Service Binding 経由でのみ到達。D1 の読み書きを担当 |
| D1 | `portfolio-contacts` | 問い合わせ・制作実績・プロフィール・スキルの保存。内部 Worker だけに Binding |
| Cron Trigger | Gateway 経由 | 問い合わせ保存期間（受付から1年）超過分の日次削除 |

Worker 名の `portflolio` は設定済みの綴りを維持しています。管理 API は本番設定でも有効（`ADMIN_API_ENABLED=true`）です。

### 自動デプロイの流れ

`main` へマージ（push）すると GitHub Actions が自動でデプロイまで行います。Pull Request ではデプロイしません。

```mermaid
flowchart TD
  PR[Pull Request 作成・更新] --> Checks[CI: FE/BE 並列検証<br/>Security: audit / CodeQL]
  Checks --> Merge[main へマージ]
  Merge --> MainCI[CI ワークフロー再実行<br/>FE/BE: lint・typecheck・test・build]
  MainCI -->|成功した場合のみ| Deploy[Deploy to Cloudflare ジョブ]
  Deploy --> BE[BE デプロイ<br/>内部 Worker → Gateway → Cron Trigger]
  BE --> FE[FE デプロイ<br/>deploy.env 読込 → void deploy]
  FE --> Verify[公開エンドポイント確認<br/>API health / プライバシーポリシー]
```

ポイント:

- デプロイジョブは `main` への push かつ検証ジョブ（`check`）成功時のみ実行されます。検証が落ちればデプロイされません。
- 順序は BE（内部 Worker → Gateway → Cron Trigger）→ FE です。
- 公開エンドポイント確認は、API health が `"status":"ok"` を返すことと、プライバシーポリシーページに保存期間の文言が含まれることを `curl --fail` で確認します。
- Security ワークフロー（FE/BE の `pnpm audit --audit-level high` と CodeQL）は CI とは別に並行実行されます。デプロイジョブの前提条件には含まれていないため、Security が失敗していてもデプロイ自体は止まりません。マージ前後に必ず結果を確認してください。
- **D1 migration の適用は自動デプロイに含まれません。** DB 変更がある場合は第4章の手順を別途実施します。

## 2. 前提条件

### 通常デプロイ（自動）

- `main` へマージできる GitHub 権限。
- GitHub Actions のリポジトリ Secret `CLOUDFLARE_API_TOKEN` が登録済みであること（未設定だとデプロイジョブが失敗し、公開済みバージョンが維持されます）。トークンは対象 Worker（`pei-portflolio`、`api-pei-portflolio`、`pei-portfolio-internal`）への Workers Editor 権限が目安です。登録手順と権限の詳細は [cloudflare.md の「mainマージ後の自動デプロイ」](cloudflare.md) を参照してください。トークンをリポジトリへコミットしないでください。

### ローカルから手動実行する場合（migration 適用・手動再公開）

- Node.js: 24.22 以上の 24 系（`>=24.22.0 <25`）
- pnpm: 10.33.2
- Cloudflare の認証・対象アカウントへの権限。BE の手動再公開では事前にログインします。

  ```sh
  # portfolio-be/ 内で実行
  pnpm exec cf auth login
  ```

- 開発者の Mac では、リポジトリルートの `./pnpm-local`（Git 対象外の `.tools` にある専用 Node・pnpm を使用）経由で実行する運用です。他のマシンでは通常の `pnpm` を使用してください。本手順書のコマンドは `./pnpm-local` 表記を基本とし、通常の `pnpm` でも読み替えられます。
- ローカル開発では Cloudflare 本番アカウント・本番 Secret は不要です（Turnstile 検証にはネット接続が必要）。

## 3. 通常デプロイ手順（DB 変更なし）

チェックリスト形式で進めます。

- [ ] 作業ブランチで変更し、PR を作成する
- [ ] PR の CI（FE/BE の lint・typecheck・test・build。BE は公開 API テスト、FE は Storybook ビルドも含む）が成功している
- [ ] PR の Security（dependency audit、CodeQL）が成功している
- [ ] API 契約を変更する場合は、既存 FE との互換性を確認している
- [ ] `main` へマージする
- [ ] GitHub Actions の CI ワークフローで、検証ジョブ → 「Deploy to Cloudflare」ジョブが成功している（BE デプロイ、FE デプロイ、公開エンドポイント確認の全ステップ）
- [ ] Security ワークフローの結果も確認する
- [ ] 第5章のデプロイ後確認を行う

補足:

- `main` への push では、実行中の古いワークフローはキャンセルされません（PR ではキャンセルされます）。短時間に複数回マージするとデプロイが並行し得るため、前のデプロイ完了を確認してから次のマージを行うのが安全です。
- 手動実行（`workflow_dispatch`）では検証のみで、デプロイジョブは実行されません（`main` への push が条件のため）。migration 適用後に FE 表示へ反映させる再デプロイは、`main` への push で実行された直近の CI ワークフローを GitHub Actions 上で再実行するか、ローカルで `./deploy-fe` を実行します。

### 手動で再公開する場合

自動デプロイが使えない場合の手動手順です。リポジトリルートで実行します。

```sh
# BE：登録済み Secret を維持して内部 Worker・Gateway・Cron を公開
./pnpm-local --dir portfolio-be run deploy

# FE：本番の公開値を読み込んでビルド・公開
./deploy-fe
```

- BE の `deploy` スクリプトは、両 Worker の dry-run ビルドとネットワーク設定検査 → 内部 Worker → Gateway → Cron Trigger の順に実行します。途中で失敗したら停止し、Gateway を単独で先行させないでください。
- FE の `./deploy-fe` は `deploy.env`（API URL・Turnstile Site Key・GitHub URL のみ。秘密情報は含みません）を読み込んで `void deploy --platform cloudflare` を実行します。`deploy.env` の値を変更した場合は FE の再ビルド・再公開が必要です。
- Secret を変更する場合のみ、Git 対象外の `.env.secrets.production` を更新して次を実行します。通常の再公開では不要です。

  ```sh
  ./pnpm-local --dir portfolio-be exec cf deploy --secrets-file .env.secrets.production
  ```

## 4. DB 変更（migration）がある場合

自動デプロイは migration を適用しません。SQL は `portfolio-be/migrations/` に追加し、ローカル検証 → 本番適用の順で手動実施します。

### 適用タイミングの判断

コード（Worker）と migration のどちらを先に反映するかは、互換性で判断します。

- **既存コードが新しいスキーマでも動く変更**（カラム・テーブル・インデックスの追加等）: migration を先に適用しても、コードのデプロイ後に適用しても問題になりにくい形です。
- **公開データの更新のみの migration**（スキル・プロフィール等のデータ更新）: FE はビルド時に公開 API（`/api/v1/skills` 等）を取得して静的コンテンツに焼き込むため（`portfolio-fe/scripts/work-content-plugin.ts`）、マージ＋自動デプロイの後に migration を適用しても、API の応答は新しくなりますが FE 表示はビルド時点の旧データのままです。表示まで切り替えるには、migration をマージ前に適用するか、適用後に FE を再デプロイ（直近の `main` 向け CI ワークフローの再実行、またはローカルで `./deploy-fe`）してください。2026-12-27 のスキル同期（migration `0021`）ではこの順序のため、API が27件でも FE は旧26件表示のままでした。
- **新しいコードが新しいスキーマを前提とする変更**: migration を先に適用してからコードをデプロイします。逆順だと、デプロイ直後から migration 適用までの間、API がエラーになります。
- **既存コードが新しいスキーマで壊れる変更**（カラム削除・改名等）: コード側を先に新旧両対応へ寄せるなど、段階を分ける必要があります。具体的な手順はリポジトリに文書化されていないため、変更ごとに個別に計画してください（要検討）。
- 過去の本番反映（2026-12-08、公開 GET 構成）では、migration 適用 → FE・内部 Worker・Gateway のデプロイの順で実施し、読取確認を行っています。分離移行時の詳細な順序は [cloudflare-network-resilience-plan.md の「本番反映の順序」](cloudflare-network-resilience-plan.md) を参照してください。

### 手順

- [ ] SQL を `portfolio-be/migrations/` に新規ファイルとして追加する（適用済み migration は書き換えない）
- [ ] ローカル D1 で検証する（`--local` 付き。対象はローカルエミュレーター）

  ```sh
  ./pnpm-local --dir portfolio-be exec cf d1 migrations apply \
    1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001 --dir ./migrations --local
  ```

- [ ] FE/BE の検証（`pnpm typecheck`、`pnpm check`、`pnpm test`、`pnpm build`）が通ることを確認する
- [ ] 適用する SQL の内容と対象 DB（本番 `portfolio-contacts`）を確認する
- [ ] 本番へ適用する（`--local` を付けないことが本番対象の条件）

  ```sh
  ./pnpm-local --dir portfolio-be exec cf d1 migrations apply \
    46929903-d2a9-46a1-bc97-314e00bc9db9 --dir ./migrations
  ```

- [ ] コードのデプロイとの前後関係が、上記の判断どおりになっていることを確認する（自動デプロイはマージで走るため、migration 先行が必要な変更ではマージ前に適用する）
- [ ] 適用後確認（次項）を行う

### 適用後確認

- 公開 GET API で対象データを確認します。例: プロフィールは `GET https://api-pei-portflolio.harrier2070.workers.dev/api/v1/profiles/pei` の応答内容を確認します。
- 公開サイトで該当画面の表示を確認します。FE 表示が旧データのままの場合は、ビルド時点の API データが焼き込まれているため、FE の再デプロイが必要です（上記「公開データの更新のみの migration」参照）。
- 問い合わせ保存に影響する変更の場合は、保存が成功すること（または管理されたテスト送信）を確認します。本番へのテスト送信を行うかどうかは、個人情報を含む行が残る点に注意して判断してください。

## 5. デプロイ後の確認

自動デプロイの公開エンドポイント確認に加えて、以下を確認します。

- [ ] 公開サイト https://pei-portflolio.harrier2070.workers.dev/ が表示される（トップ、変更した画面）
- [ ] API health: `GET https://api-pei-portflolio.harrier2070.workers.dev/api/health` が `{"status":"ok"}` を返す
  - 注意: health は Gateway の生存確認のみで、内部 Worker や D1 の停止は検知しません。次の公開 GET 確認も必ず行ってください。
- [ ] 公開 GET API が応答する（例: `/api/v1/profiles/pei`、制作実績一覧）。制作実績・プロフィールは API 依存のため、静的ページが表示できても API 障害時はエラー表示になります
- [ ] 今回の変更箇所を目視確認する（表示文言、画像、データ等）
- [ ] 問い合わせフォームに影響する変更の場合は、フォーム表示と Turnstile の動作を確認する
- [ ] GitHub Actions の Security ワークフロー結果を確認する

## 6. 失敗時の対応

### CI（検証ジョブ）失敗

- デプロイは実行されません。本番は変更前のままです。
- 失敗ステップ（lint / typecheck / test / build）を確認し、PR ブランチで修正します。インストール成功後は途中のチェックが失敗しても残りを実行する設定のため、複数の失敗をまとめて確認できます。

### Security 失敗

- デプロイは止まりませんが、放置しないでください。dependency audit は high 以上で失敗します。対象パッケージと修正版を特定し、依存更新の PR で対応します。

### デプロイジョブ失敗

- まず失敗ステップを特定します（認証情報チェック / BE デプロイ / FE デプロイ / 公開エンドポイント確認）。
  - `CLOUDFLARE_API_TOKEN` 未設定・期限切れの場合は、GitHub Secret を差し替えてから再実行します。トークンに有効期限を設けた場合は期限前に更新する運用です。
  - BE デプロイ成功後に FE デプロイが失敗した場合は、BE のみ新しい状態になります。API 互換性を確認したうえで、原因を直して再デプロイ（再マージではなく、ワークフローの再実行または手動再公開）します。
  - 公開エンドポイント確認で失敗した場合は、デプロイ自体は完了している可能性があります。第5章の確認を手動で行い、health と公開 GET のどちらが落ちているか切り分けてください。
- 切り戻し（ロールバック）の具体的なコマンド手順はリポジトリに文書化されていません（復旧方針は下記参照）。Worker の旧バージョンへの切り戻しを行う場合は、Cloudflare ダッシュボード／CLI の仕様を確認したうえで実施してください（要検討・未文書化）。

### migration 失敗

- 適用コマンドのエラー内容と、どこまで適用されたかを確認します。未適用の migration が残っている状態でコードだけが新しいスキーマ前提になっていると API エラーになるため、コードとスキーマの整合を優先して復旧します。
- DB の誤更新からの復旧方針は [cloudflare-network-resilience-plan.md の「復旧手順」](cloudflare-network-resilience-plan.md) に文書化されています。要点:
  1. 問い合わせを一時停止する（Gateway の `CONTACT_ENABLED` を `false` にして再デプロイ。新規 POST は 503、閲覧 API は維持）
  2. 障害発生時刻・デプロイ版・requestId を記録する（ログに個人情報をコピーしない）
  3. コード障害なら Gateway／内部 Worker の整合する版へ切り戻す
  4. DB 誤更新なら D1 Time Travel（Free は7日以内の地点）で復元し、スキーマ・公開データ・問い合わせ件数・マイグレーション管理表の整合を確認する。復元時刻以降の正当な問い合わせが失われる可能性を記録する
  5. 読取と管理されたテスト送信を確認して受付を再開し、復旧時間と失われた期間を記録する
- Time Travel 復旧演習は未実施と明記されています。復旧時間・RPO/RTO は未計測で保証されません。

### コードの切り戻し（一般的な選択肢・要検討）

リポジトリに切り戻し手順の文書化はないため、以下は一般的な選択肢として区別して記載します。実施前に影響を確認してください。

- 問題の PR を revert する PR を作成し、通常手順でマージして自動デプロイする（migration を伴う変更では、スキーマ側が戻らない点に注意）
- Cloudflare 側で Worker の旧バージョンへ切り戻す（手順は未文書化）

## 7. 注意事項

- **管理 API は本番でも有効です**（`ADMIN_API_ENABLED=true`）。利用開始の順序は、本番 D1 への migration `0024`（監査ログ）適用 → 管理者登録（`portfolio-be/` で `pnpm admin:create:production <メールアドレス>`。確認文字列 `production` とパスワードの対話入力が必要）→ マージ（自動デプロイ）→ ログイン・validate・PATCH・ログアウトの確認、を推奨します。監査ログの記録はベストエフォートのため、migration 未適用でもログイン自体は止まりませんが、監査が残らない状態を避けるため先に適用してください。
- **管理 API の緊急停止**は、`portfolio-be/cloudflare.config.ts` の `ADMIN_API_ENABLED` を `false` へ変更して再デプロイします（Gateway が中継前に 503 を返し、認証情報の日次整理も止まります）。既存セッションは最長1時間で失効します。
- **`--local` の付け忘れ・付け過ぎに注意してください。** migration コマンドは `--local` の有無で対象がローカル／本番に切り替わります。本番適用前に、コマンド文字列と対象 DB ID を必ず目視確認してください。
  - ローカル: `1a72f9a0-7c3b-4c71-aef9-c3d6fb7bf001` ＋ `--local`
  - 本番: `46929903-d2a9-46a1-bc97-314e00bc9db9`（`--local` なし）
- **シークレットを書かないでください。** API トークン、Turnstile Secret Key 等は GitHub Secret / Cloudflare Secret / Git 対象外ファイルで管理し、リポジトリや手順書・ログに残さないでください。`VITE_*` 環境変数はビルド成果物に埋め込まれるため、Secret Key を設定してはいけません。
- ログに問い合わせ内容・氏名・メールアドレス・トークンを出力しない設計です。障害対応時の記録にも個人情報をコピーしないでください。
- 無料枠（Workers Free / D1 Free）前提の運用です。アカウントが Paid になっている場合は使用量によらず基本料金が発生します。契約プランと利用量はダッシュボードで確認してください。
- URL・Worker 名を変更する場合は、FE の `deploy.env`、BE の許可 Origin、Turnstile の許可ホスト名、Cloudflare 設定をまとめて更新する必要があります（詳細は cloudflare.md）。
- 適用済み migration ファイルは書き換えず、変更は新規 migration として追加してください。

## 付録: 2026-12-27 の実績（PR #8）

- PR #8（脆弱性修正＋アーキテクチャ画像差し替え＋趣味変更）を `main` へマージしたところ、CI 成功後に「Deploy to Cloudflare」ジョブが BE → FE の順でデプロイし、公開エンドポイント確認まで成功しました。Security（dependency audit、CodeQL）も成功しました。
- アーキテクチャ画像は静的アセットのためデプロイのみで反映されました。
- 趣味変更はデータのみの migration（`0019_update_profile_hobbies.sql`）のため、自動デプロイでは反映されず、本番 D1 への手動適用が別途必要でした（第4章の手順）。
