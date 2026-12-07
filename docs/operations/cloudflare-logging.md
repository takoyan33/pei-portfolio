# Cloudflareログ設計・設定と実装計画

作成日: 2026-11-27。現在のポートフォリオにログを追加するための設計書です。**この文書の追加では、コード・本番設定・通知先を変更していません。** ダッシュボード側の現在のログ保存設定も未確認です。

関連: [現行構成](cloudflare.md) / [耐障害性と実装計画](cloudflare-network-resilience-plan.md)

## 1. 何を確認できるようにするか

- 問い合わせが成功したか、入力・認証・保存のどこで失敗したか。
- APIの処理時間と、Turnstile・D1それぞれの処理時間。
- リリース後に5xxやタイムアウトが増えていないか。
- 利用者から伝えられた問い合わせIDから、該当リクエストを調査できるか。

名前・メールアドレス・本文をログに記録せずに調査できる形にします。ログは問い合わせデータのバックアップや受付台帳の代わりにしません。

## 2. ログの種類

| 種類 | 用途 | 注意点 |
| --- | --- | --- |
| Workers Logs | 保存された呼び出し・カスタムログ・エラーの検索 | 保存期間・収集量・権限を確認 |
| Real-time logs | デプロイ直後の動作確認 | 過去ログの保存ではない。高トラフィック時は間引かれる場合がある |
| アプリの構造化ログ | 検証失敗・保存失敗など業務上の結果 | 明示的にコードへ追加する |
| ブラウザのConsole | FEの実行エラー調査 | 自動的にWorkerログへ送られるわけではない |
| 外部監視 | サイト/APIの応答停止を検知 | Workerが実行されない障害も検出する |

Workers Logsは呼び出し情報やカスタムログを保存・検索でき、Real-time logsは即時調査に使います。[Workers Logs公式](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)、[Real-time logs公式](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/)

## 3. FE・BEでの扱い

```mermaid
flowchart LR
  B[ブラウザ] --> F[FE Static Assets]
  B --> A[BE Worker]
  A --> T[Turnstile]
  A --> D[(D1)]
  A --> L[構造化ログ<br/>requestId・結果・所要時間]
  L --> W[Workers Logs]
  W --> Q[ダッシュボードで検索]
  W -. 導入後 .-> N[監視・通知]
  M[Cloudflare外の監視] -->|HTTP応答確認| F
  M -->|health確認| A
```

### FE: pei-portflolio

FEは静的配信が中心です。Workerコードを実行しないアセット配信について、BEと同じconsoleログが出るとは想定しません。アクセス解析を目的にすべての静的リクエストをWorkerへ通す変更もしません。

- ページの到達性は外部HTTP監視で確認する。
- UIの不具合はブラウザのConsole・Networkで確認する。
- 問い合わせエラー時には、BEが返す `X-Request-Id` を「調査用ID」として表示する計画とする。
- CORSの `exposeHeaders` に `X-Request-Id` を追加し、別オリジンのFEから読み取れるようにする。
- ブラウザエラーの遠隔収集は別途検討。導入するなら送信内容、同意・プライバシー表示、サイズ制限、濫用対策を設計する。

### BE: api-pei-portflolio

現行の `src/index.ts` は例外を捕捉して503等を返しますが、原因別のアプリログを出していません。返すメッセージは簡潔に保ちつつ、サーバー側に固定のイベント名と処理段階を記録します。

## 4. 記録するフィールド

| キー | 例・方針 |
| --- | --- |
| event | `request_completed` / `contact_saved` / `contact_failed` |
| requestId | Worker側で生成するUUID。受信ヘッダーをそのまま信用しない |
| service | `portfolio-be` |
| environment | `production` / `staging` / `development` |
| route | `/api/contact` など固定ルート名。生URL・クエリ文字列は出さない |
| method / status | `POST` / `503` |
| stage | `validation` / `turnstile` / `database` |
| errorCode | `INVALID_INPUT` / `TURNSTILE_UNAVAILABLE` / `DB_WRITE_FAILED` 等の固定値 |
| durationMs | リクエスト全体の経過時間 |
| dependencyDurationMs | 必要時のみ外部通信・保存処理の時間 |
| release | ビルド時に設定するコミットSHAなど |

requestIdは「1回のHTTP要求」を追跡します。将来追加するsubmissionIdは「再送を含む同じ問い合わせ」を識別します。役割を混同しません。

### 構造化ログの例（未実装）

```ts
console.info({
  event: "contact_saved",
  service: "portfolio-be",
  environment: "production",
  requestId,
  route: "/api/contact",
  method: "POST",
  status: 201,
  durationMs: Date.now() - startedAt,
});

console.error({
  event: "contact_failed",
  service: "portfolio-be",
  environment: "production",
  requestId,
  stage: "database",
  errorCode: "DB_WRITE_FAILED",
  status: 503,
});
```

この例はそのまま貼る完成コードではありません。loggerヘルパーで許可したキーだけを受け付け、未加工のRequest・Errorを渡せない型にします。

### ログレベル

| レベル | 対象 |
| --- | --- |
| info | 正常完了・保存成功 |
| warn | 入力不正、認証拒否、レート制限など想定内の拒否 |
| error | 外部サービス到達不能、DB失敗、未処理例外 |

リクエスト完了は共通ミドルウェアで1回だけ出力し、詳細イベントは必要な失敗・保存結果に絞ります。全catchで同じエラーを重複記録しないよう責務を決めます。

## 5. ログに出さないもの

- 名前・メールアドレス・問い合わせ本文。
- Turnstileトークン、Secret、Authorization、Cookie。
- リクエスト/レスポンスの全文や全ヘッダー。
- IPアドレスや、利用者の入力を含むURL・クエリ文字列。
- SQLパラメーターや外部APIレスポンスの全文。

`console.error(error)` も、例外メッセージにSQLや入力値が含まれる可能性を確認せず使用しません。まず固定errorCodeとstageを記録します。スタックが必要ならメッセージを除去した安全な形式を検討します。

この規約はアプリ独自ログの方針です。プラットフォームが自動収集するURL・ヘッダー等のフィールドもステージングで確認し、必要に応じて収集設定やURL設計を調整します。

## 6. Cloudflareの設定手順

1. CloudflareダッシュボードのWorkers & Pagesで対象Workerを選択する。
2. ObservabilityでWorkers Logsの保存設定と現在の記録を確認する。
3. 開発・ステージングで構造化ログを実装し、個人情報が混入しないことを確認する。
4. サンプリングと保存期間・利用枠を確認し、本番設定をコードに反映する。
5. デプロイ後に成功・入力不正・依存先失敗を確認し、requestIdで追跡できるか調べる。

公式のWrangler形式では次の設定が示されています。[公式設定例](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)

```json
{
  "observability": {
    "enabled": true,
    "head_sampling_rate": 1
  }
}
```

**このリポジトリはBEがcfの `cloudflare.config.ts`、FEがVoidの `void.config.ts` を使っています。上記JSONを直接貼り付けないでください。** 導入バージョンの型・スキーマで対応する設定を確認し、生成されたデプロイ設定に反映されることをdry-runで検証します。`.cloudflare/` 内の生成物を直接編集して管理しません。

新規Workerで既定のobservabilityが有効になる場合もありますが、このプロジェクトの保存状態はダッシュボードで実際に確認してから判断します。

### サンプリングと費用

初期検証では低トラフィックを前提に100%収集を候補とします。収集量・利用プランを確認して本番値を決め、ログ出力を無制限に増やしません。

リクエスト単位のhead samplingを下げると、失敗したリクエストもログが残らない可能性があります。「成功だけ間引き、エラーは必ず残る」とは扱いません。監視はHTTPメトリクスや外部監視も併用します。保持期間や料金は導入時の契約・公式資料で確認し、長期保存を必要とする場合は外部出力を別途設計します。

## 7. ログの見方・調査手順

保存ログは対象WorkerのObservability、直近の実行はLogsのLiveから確認します。公式のリアルタイム確認には `wrangler tail` もありますが、このリポジトリにはWranglerを直接導入していません。cfでの対応コマンドは導入時に `cf cli search "view worker real time logs"` で調べてください。[リアルタイムログ公式](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/)

| 症状 | 絞り込む条件・次の確認 |
| --- | --- |
| 問い合わせが失敗 | requestId、時刻、serviceで特定 |
| 400が多い | validationとturnstileをstageで分ける |
| 403 | FE_ORIGINと実際のアクセス元を確認。全Originをログに出さない |
| 503が多い | errorCodeでTurnstileとDBの失敗を分ける |
| 処理が遅い | durationMsと依存先時間を比較 |
| ログが見つからない | 対象環境、時刻範囲、保存設定、サンプリング、Worker実行有無を確認 |

ダッシュボードのフィールド名・検索構文は実際のイベントを見て決めます。未確認のSQLを本番の監視クエリとして固定しません。

## 8. 通知の方針

当初は5xx、依存先エラー、外部監視失敗を通知候補にします。入力不正を1件ごとに通知するとノイズが多いため、期間内の増加を見ます。

Workers Issuesは失敗の集約、Monitorsはログクエリの条件監視に利用できます。利用可能なデータセット・通知先・権限を先に確認し、誤検知・通知間隔を調整します。生の例外情報を通知へ転送せず、安全なログだけを対象にします。[公式: 通知と監視](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)

通知先は未決定です。この文書の作成ではメール・Slack等への接続や送信を行いません。

## 9. 実装計画

| 段階 | 作業 | 完了条件 |
| --- | --- | --- |
| 1. 現状確認 | 本番・ステージングの保存設定、保持期間、利用枠を確認 | 現状と採用設定を記録 |
| 2. Logger追加 | `portfolio-be/src/logger.ts` に許可フィールド型と出力処理を追加 | 禁止データを渡さない構造になる |
| 3. BEへ組み込み | requestId生成、完了ログ、依存先別の失敗分類、レスポンスヘッダー | すべての正常・異常経路を追跡可能 |
| 4. FEへ組み込み | 調査用IDの表示、CORS exposeHeaders追加 | 失敗時に利用者がIDを確認できる |
| 5. テスト | 成功、入力不正、認証失敗、DB失敗、未処理例外、ログ漏洩の検証 | 架空の機密文字列が全ログに含まれない |
| 6. 公開・観測 | 設定反映、dry-run、デプロイ、ダッシュボードで検証 | 保存ログの検索と実リクエストを突き合わせられる |
| 7. 通知 | 通知先・閾値・頻度を決定して設定 | ステージングの障害で通知確認 |

ログ変更はAPIの保存成功条件や公開範囲を変えないように実装します。問い合わせの個人情報を本番テストに使わず、DB障害等の故障注入はステージングで行います。

将来Service Binding・Queueを導入した際はrequestIdを明示的に伝播し、submissionIdで再送とConsumerの処理を関連付けます。Queue滞留・DLQ監視は別途追加します。
