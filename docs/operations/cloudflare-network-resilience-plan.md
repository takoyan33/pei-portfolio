# Cloudflareネットワーク設計・耐障害性と実装計画

更新日: 2026-12-08。**月額0円の無料枠を前提に実装。D1移行とFE・BEデプロイは[本番反映記録](deployment-2026-12-08.md)のとおり実施済みです。**

## 1. 今回の範囲と費用

Workers Free・D1・Turnstile・Service Bindingで構成します。有料プランへの切替、Queues、外部監視契約、独自ドメイン、VPC、別クラウドのサーバーは追加しません。Service Binding自体に追加料金はありません。[公式: Service Binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)

| 対象 | 無料枠・今回の使い方 |
| --- | --- |
| Workers Free | 100,000リクエスト/日、CPU 10ms/呼出。アカウント全体の利用量に注意 |
| 静的アセット | リクエスト無料。FEの静的配信を維持 |
| D1 Free | 読取500万行/日、書込10万行/日、合計5GB。インデックス更新も書込を消費 |
| Workers Logs | Gatewayのリクエストを10%サンプリング。外部へのログ転送なし |
| Time Travel | Freeの復元可能期間は7日。復旧演習は別途必要 |

料金・制限の根拠: [Workers料金](https://developers.cloudflare.com/workers/platform/pricing/)、[D1料金](https://developers.cloudflare.com/d1/platform/pricing/)、[Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)、[D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)。確認日: 2026-12-02。

**0円の条件はアカウントがFreeであることです。** コードから契約プランは固定できず、現在の契約・既存課金サービスは未確認です。本番反映前にダッシュボードのSubscriptionsと利用量を確認します。既にPaidの場合、無料相当の使用量でも基本料金は発生します。本実装は自動課金停止機構ではありません。

無料枠超過・DB障害時は受付を成功扱いにせずエラーを表示します。保存直後の通信断では保存済みの可能性があるため、同じ受付IDでの再送で重複を防ぎます。プラットフォームで実行自体を拒否された場合、アプリの503やログが返らない可能性もあります。

## 2. 実装した構成

```mermaid
flowchart LR
  B[ブラウザ] --> F[FE 静的アセット]
  B -->|公開API| G[Gateway: api-pei-portflolio]
  G -->|問い合わせの認証| T[Turnstile]
  G -->|Service Binding| I
  subgraph Private[公開URLを持たない処理領域]
    I[pei-portfolio-internal] -->|D1 Binding| D[(portfolio-contacts)]
  end
  G --> L[最小限の構造化ログ]
```

これはプライベートサブネットではありません。WorkersにCIDRやSecurity Groupを設定せず、公開経路とBindingの権限で分離します。

| 対象 | 責務・権限 | 設定/実装 |
| --- | --- | --- |
| FE | 閲覧・入力・受付ID生成。DB権限なし | `portfolio-fe/src/components/ContactForm.tsx` |
| Gateway | Origin・サイズ・入力・Turnstile検証、公開GET APIの中継。DB権限なし | `portfolio-be/src/index.ts`、`cloudflare.config.ts` |
| 内部Worker | 入力再検証、D1保存、制作実績・プロフィール読取 | `portfolio-be/src/internal.ts`、`vite.config.ts` |
| D1 | 問い合わせ・制作実績・プロフィール保存 | 内部WorkerだけにDB Binding |

内部Workerは `workersDev: false`、`previewUrls: false`。Custom Domain/Route/イベント入口は設定しません。ViteのauxiliaryWorkersでローカルも2 Worker構成にします。`pnpm build` は両Workerをdry-runし、生成された設定から非公開設定とGatewayのDB権限不在を検査します。これは本番の既存Route・Domainの残存を検査するものではないため、本番反映時にも棚卸しが必要です。

公開API URLは維持します。GETは `/api/portfolios`、`/api/portfolios/:id`、`/api/histories`、`/api/job`、`/api/licenses` のみ中継し、任意の内部パスへのプロキシにはしません。`/internal/contact` は公開Gatewayから到達できません。CORSは認証の代替ではありません。

## 3. 重複保存防止と障害時の動作

```mermaid
sequenceDiagram
  participant F as FE
  participant G as Gateway
  participant I as 内部Worker
  participant D as D1
  F->>F: 確認時にUUID生成
  F->>G: 本文・submissionId・新しい認証トークン
  G->>G: 入力・Origin・Turnstile検証
  G->>I: トークンを除いた検証済み本文
  I->>D: transaction: INSERT ON CONFLICT + SELECT
  D-->>I: 保存された内容
  I->>I: 同じIDの内容を照合
  I-->>F: 同内容201 / 異内容409 / 保存障害503
  Note over F,D: 応答喪失後は同じIDと新しいトークンで手動再送
```

- `0004_contact_submission_id.sql` でNULL許容の `submission_id` とUNIQUEインデックスを追加。既存行を削除・書換しません。
- 新規API送信にはUUIDが必須です。D1 batchのトランザクションでINSERTと内容照合を実行します。
- 同じID・正規化後の同じ本文なら201。違う本文なら409で既存行を変更しません。レスポンスに保存済みの個人情報を含めません。
- FEは再送・未変更の編集ではIDを保持し、内容変更・成功後の新規送信でIDを更新します。Turnstileは毎回取り直します。POSTの自動リトライはしません。
- 入力とIDの保持は画面を開いている間のメモリ内のみです。ページ再読込・タブ終了・別端末では保持されません。個人情報をlocalStorageに保存しません。
- Turnstile待機8秒、内部呼出5秒、FE待機15秒。タイムアウトは処理取消・未保存の保証ではありません。

| 障害 | 現在の動作 |
| --- | --- |
| DB/内部Worker障害 | 問い合わせは503等。FE入力保持、再認証後に手動再送 |
| 認証障害 | 認証を迂回せず400/503。入力保持 |
| 応答喪失 | 保存済みの可能性を表示。同一ID再送で照合 |
| API停止 | 静的なページ枠・ビルド済みZenn記事は表示可能。制作実績・AboutのAPI依存部分はエラー表示 |
| 無料枠上限 | 受付停止を許容。有料化による自動継続なし |
| Cloudflare全体障害 | 本構成では解消できない。GitHub等の既存連絡先を利用 |

内部Workerの分離は攻撃経路を減らす対策です。DBや基盤の冗長化、別リージョンへの独自フェイルオーバーを実装したものではありません。

## 4. ログと運用

Gatewayは `requestId`、`stage: gateway`、`status`、`durationMs` のみをJSONで出力し、`X-Request-Id` を返します。本文・名前・メール・IP・トークン・生の例外・URLをアプリログへ出しません。プラットフォームの付随メタデータは別途閲覧権限で管理します。

Gatewayの収集率10%、invocation logs無効、query stringマスキング有効。内部WorkerのObservabilityは無効です。ログは全件監査や保存完了の証明には使えません。DashboardのWorkersリクエスト/エラー率・D1 Row Metricsと併せて確認します。外部の死活監視・自動通知は未導入です。

`GET /api/health` はGatewayの生存確認のみ。内部WorkerやD1が停止していても200になるため、公開GET APIの確認も必要です。

### 問い合わせの一時停止

Gatewayの `CONTACT_ENABLED` を文字列 `false` に変更し再デプロイすると、新規POSTは503になります。閲覧APIは維持します。反映前に開始した書込は完了し得るため、復元操作の前に進行中の処理が落ち着いたことも確認します。再開時は `true` に戻します。

### 復旧手順

1. 問い合わせを停止し、障害発生時刻・デプロイ版・requestIdを記録する。ログに個人情報をコピーしない。
2. コード障害ならGateway/内部Workerの整合する版へ切り戻す。旧GatewayはDB Bindingも必要。0004の追加カラム/索引は残す。
3. DB誤更新なら対象DB・復元地点・復元後に失われる正常受付を確認する。Time Travelの7日以内の地点を選ぶ。復元は今回自動実行しない。
4. Cloudflare DashboardのD1 Time Travelで復元し、テーブル・0004を含むスキーマ・公開データ・問い合わせ件数を確認する。古い地点ではマイグレーション管理表も戻るため整合を確認する。
5. 復元時刻以降の正当な問い合わせが失われる可能性を記録する。Queueや独立バックアップはないため完全復旧を保証しない。
6. 内部Binding経由の読取・管理されたテスト送信を確認し、受付再開。復旧時間と失われた期間を記録する。

復旧時間・RPO/RTO・5分以内の検知は未計測で、保証しません。

## 5. 移行・検証計画

| 項目 | 状態 |
| --- | --- |
| 冪等保存・FE受付ID保持 | 実装済み |
| Gateway/内部Worker分離・ローカル構成 | 実装済み |
| 両Workerビルドの非公開設定検査 | 実装済み |
| 最小ログ・問い合わせ停止設定・復旧手順 | 実装済み |
| 契約プラン/本番公開経路の棚卸し | 本番反映前に実施 |
| 本番0004～0009適用・FE/内部Worker/Gateway反映 | 実施済み。読取確認は[本番反映記録](deployment-2026-12-08.md)を参照 |
| 本番外部到達拒否・Time Travel復旧演習 | 未実施 |
| Queues/DLQ・有料監視・VPC | 今回対象外 |

### 本番反映の順序

1. アカウントがFreeであること、DB ID、Secret、既存Route/Domain、現在の版を確認する。
2. `pnpm typecheck`、`pnpm check`、`pnpm test`、`pnpm build` をFE/BEで実行し、ローカルD1で0004を検証する。
3. 本番D1へ0004までのマイグレーションを適用する。既存データは残る。
4. 受付ID付きFEを先に公開する。旧BEは追加フィールドを無視できる。更新前から開いている旧FEのフォームは新BEで400になるため、再読込を案内する。
5. BEで `pnpm build` 後、`pnpm exec cf deploy --prebuilt --worker pei-portfolio-internal` を実行。DB Bindingと非公開設定を確認する。
6. `pnpm exec cf deploy --prebuilt` でGatewayを反映。必要な場合だけ `--secrets-file .env.secrets.production` を指定する。`cf deploy` 単独は内部Workerをデプロイしないので注意。
7. 公開GET/POST、拒否されるOrigin・認証、同じIDの再送、内部Workerのworkers.dev・preview・Domain/Routeからの外部到達拒否を確認する。

通常の `pnpm deploy` は両Workerのビルド検査→内部Worker→Gatewayを順に実行します。DB移行とFE公開は自動では行いません。途中で失敗した場合は停止し、Gatewayを単独で先行させないでください。

### 検証で扱うケース

- SQLite上の実際のマイグレーション、旧行保持、並列API再送、応答破棄後の再送、409、DB障害。
- FEの正規化した同内容でのID維持、内容変更時の更新、成功後の新規ID。
- GatewayのOrigin・Turnstile検証、公開GET API互換、内部パスを外へ公開しないこと。
- ビルド出力の内部Worker非公開・Gateway DB Bindingなし。

SQLiteテストはCloudflare本番の同時実行・無料CPU制限・ネットワークの再現ではありません。本番反映時の疎通確認を別に実施します。

### 今回の検証結果（2026-12-02）

- FE 37件・BE 29件のテスト、両側の型チェックと本番ビルドが成功。
- Lintはエラーなし。FEに既存CSSの警告9件と既存テストの情報1件あり。
- ローカルD1へ0004を適用済み。
- ローカル実行でGateway→Service Binding→内部Worker→D1のGET疎通を確認。health・histories・portfoliosは200、公開入口の `/internal/contact` は404。requestIdヘッダーも確認。
- 本番への送信・デプロイ・DB移行・契約変更は行っていません。
