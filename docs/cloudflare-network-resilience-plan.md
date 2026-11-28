# Cloudflareネットワーク設計・耐障害性と実装計画

作成日: 2026-11-27。**提案段階であり、この文書の構成変更は未実装です。** 現行構成は [cloudflare.md](cloudflare.md) を参照してください。本書はネットワーク分離と障害対策を分けて設計します。

## 1. 採用する方向性

現状の規模では、Workers・D1を維持し、次の順に進める案を推奨します。

1. 公開入口を必要最小限にし、Service Bindingで内部Workerへ接続する。
2. 再送時の二重保存を防ぎ、監視と復旧手順を整える。
3. D1の一時障害中も問い合わせを受け付けたい場合、Queuesと非公開Consumerを追加する。
4. 自前のプライベートIPを持つサーバーが必要になった場合にWorkers VPCを検討する。

「非公開にすること」は攻撃経路を減らす対策です。それだけでDB障害やCloudflare全体の障害に耐えられるわけではありません。

## 2. プライベートサブネットとの違い

Workers・D1はマネージドサービスです。現在のWorkerやD1にサブネットCIDR、ルートテーブル、Security Groupを割り当てる設計にはしません。

| 目的 | この構成で使う方法 | 意味・限界 |
| --- | --- | --- |
| BEをインターネットから直接呼ばせない | Service Bindingと公開経路の無効化 | Worker間の明示的な接続に限定 |
| DBをブラウザへ公開しない | D1 Binding | DB操作は許可されたWorker内で実行。管理API・管理者権限は別途管理 |
| 自分だけが管理機能を使う | Cloudflare Access等で認証・認可 | 公開フォームと管理経路は分離。管理APIにも適用 |
| プライベートIPのサーバーに接続 | Workers VPC + Tunnel等 | 別環境のネットワークへ接続する機能 |
| 障害時に書き込みを再試行 | Queues + 冪等なConsumer | 保持期限・無料枠・Cloudflare共通障害に限界あり |

Service Bindingは公開URLを使わずWorkerを呼び出せます。非公開Workerを構成できることが、今回の分離案の根拠です。[公式: Service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)

## 3. 現状と移行先

### 現状

```mermaid
flowchart LR
  B[ブラウザ] --> F[公開FE: 静的アセット]
  B --> A[公開BE: Hono]
  A --> T[Turnstile検証]
  A --> D[(D1)]
```

- FEとBEは別々のworkers.devオリジン。
- BEは入力検証・Turnstile検証後、D1への保存完了時に201を返す。
- D1が失敗すると503。本文はブラウザに保持するが、サーバー側への受付は成立していない。
- タイムアウト時は「保存済みだが応答だけ失った」可能性があり、現状の再送では重複保存を防げない。

### 推奨する最終形

```mermaid
flowchart LR
  subgraph Public[公開する入口]
    F[FE Static Assets]
    G[問い合わせGateway Worker]
  end
  B[ブラウザ] -->|閲覧| F
  B -->|POST /api/contact| G
  G -->|トークン検証| T[Turnstile]
  subgraph Internal[公開URLを持たない処理・保存]
    I[受付Worker]
    Q[Contact Queue]
    C[保存Consumer Worker]
    D[(D1)]
    L[Dead Letter Queue]
    I -->|永続的な送信完了を待つ| Q
    Q --> C
    C -->|冪等INSERT| D
    Q -->|再試行上限到達| L
  end
  G -->|Service Binding| I
```

これはCIDRによるサブネット境界ではなく、公開経路とBindingの権限境界です。初期段階では受付Workerから直接D1へ保存し、QueueとConsumerは後の段階で追加します。

| コンポーネント | 必要な接続・権限 | 不要な権限 |
| --- | --- | --- |
| FE | 公開アセット、公開API URL、Turnstile Site Key | D1・Queue・Secret |
| Gateway | Turnstile Secret、受付WorkerへのService Binding | D1・Consumer直接呼び出し |
| 受付Worker | Queue producer（導入前はD1） | 公開URL・管理操作 |
| Consumer | Queue consumer、D1 | 公開URL・Turnstile Secret |
| 運用担当 | D1復旧、DLQ確認・再投入 | 一般閲覧者への権限共有 |

内部Workerではworkers.devだけでなく、preview/version URL、Custom Domain、Route、不要なイベント入口も棚卸しします。単にURLを隠したり、CORSを限定したりするだけでは非公開化になりません。設定の実際のキーは導入済みcf/Voidのスキーマで検証し、外部から到達できないことを試験します。[公式: workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)

### 公開Gatewayの置き場所

**最初は現在の公開BEのURLをGatewayとして維持**します。FEの静的配信を変えずに移行でき、既存FEにも影響を抑えられます。Gatewayが入力・Origin・Turnstileを検証し、内部Workerへ検証済みデータを渡します。内部側でもデータ構造は検証し、ブラウザから送られた「検証済みヘッダー」を信用しません。

将来、同一オリジンにしたい場合はFE側の `/api/*` だけをWorker処理へ振り分けます。その際はVoidの `output: static`、Static Assetsのルーティング、キャッシュ規則を再設計します。すべてのページ閲覧をGateway実行に通す変更は避けます。

独自ドメインを導入する場合は費用が発生し得ます。workers.dev上で任意のゾーンWAF設定が使えるとは仮定せず、プラン・ドメインごとの適用範囲を確認します。

## 4. 本当にプライベートサブネットが必要な場合

既存のプライベートAPI、特殊なDB、常駐プロセスなどが必要なら次の構成を検討します。

```mermaid
flowchart LR
  B[ブラウザ] --> W[公開Worker]
  W --> V[Workers VPC Service]
  V --> T[Cloudflare Tunnel]
  subgraph Private[別環境のプライベートサブネット]
    X[Tunnelコネクター]
    A[内部API]
    D[(内部DB)]
    X --> A --> D
  end
  T --> X
```

Workers VPCは、Workerをサブネットに移すものではなく、Workerからプライベートネットワーク内のサービスへ接続する仕組みです。サービス単位に限定できるVPC Serviceを優先し、ネットワーク全体を許可するVPC Networkは必要範囲を検討します。現時点の公式資料にはbetaの注意書きがあるため、仕様変更と利用条件を導入前に再確認します。[VPC Services](https://developers.cloudflare.com/workers-vpc/configuration/vpc-services/)、[VPC Networks](https://developers.cloudflare.com/workers-vpc/configuration/vpc-networks/)

この案ではサーバー、内部DB、Tunnelコネクターの稼働・費用・バックアップを自分で管理します。可用性を求めるならコネクターとAPIを異なる障害領域へ配置し、DBも冗長化する必要があります。ポートフォリオの問い合わせだけを目的に現行D1から移行する優先度は低いと判断します。

## 5. 耐障害性の設計

### 冪等性：同じ問い合わせを一度だけ保存する

- FEが送信単位の `submissionId`（UUID）を生成し、同じ内容の再送では維持する。
- D1に `submission_id` のUNIQUE制約を追加する。アプリ内の事前SELECTだけで重複判定しない。
- 同じID・異なる内容は409にする。正規化した内容の照合方法を決め、ID衝突で他人の内容を上書きしない。
- キューの再配信も同じIDで処理し、既存行と一致すれば成功としてackする。
- 既存データは新カラムをNULL許容で追加するなど、段階的に移行する。新規リクエストではID必須にする。

Turnstileのトークンは再利用しません。ブラウザ再送時には新しいトークンを取得し、submissionIdは保持します。IDだけを知る未認証リクエストへ、保存済み本文やメールアドレスを返さない設計にします。

### 非同期受付：D1障害を一時的に吸収する

```mermaid
sequenceDiagram
  participant FE as ブラウザ
  participant G as Gateway/受付
  participant Q as Queue
  participant C as Consumer
  participant D as D1
  FE->>G: ID・本文・新しいTurnstileトークン
  G->>G: 入力・トークン・レート制限を確認
  G->>Q: メッセージを送信
  Q-->>G: 送信完了
  G-->>FE: 202 受付完了（保存待ち）
  Q->>C: 配信
  C->>D: submission_id付きINSERT
  alt 保存成功または同一データ保存済み
    D-->>C: 成功
    C->>Q: ack
  else DBが一時的に利用不可
    C->>Q: 遅延retry
  end
```

Queueへの送信完了前に202を返しません。`waitUntil()`だけで保存を後回しにせず、受付の耐久性を確認します。Queue自体への送信が失敗した場合は503を返し、FEが入力を保持します。

202はD1保存完了ではありません。画面は「受け付けました」と表示し、「保存済み」とは表示しません。受付状況APIは初期段階では追加せず、DLQ・滞留監視を運用側で持ちます。

再試行上限、遅延、DLQ、再投入手順をセットで実装します。DLQなしで上限に達したメッセージは失われるため、必ず設定します。再配信・保存後のack失敗を想定した冪等性が必要です。[Retries](https://developers.cloudflare.com/queues/configuration/batching-retries/)、[Dead Letter Queues](https://developers.cloudflare.com/queues/configuration/dead-letter-queues/)

**保持期限は無期限ではありません。** 確認時点の料金ページではFreeは10,000 operations/日、保持24時間、Paidは標準4日・最大14日です。再試行でも操作数を消費します。別のDLQガイドにある「4日」をFreeにも適用できると解釈せず、導入アカウントの実際の保持設定を確認します。通常配送でもwrite/read/deleteの3操作が目安です。[Queues料金](https://developers.cloudflare.com/queues/platform/pricing/)

QueueとDLQには問い合わせの個人情報が含まれます。権限・保持期限・削除・ログのマスキングをD1と同様に管理します。

### バックアップと復旧

D1 Time Travelは、確認時点でFreeは過去7日、Paidは30日の復元に対応します。読み取りレプリカは読み取りの遅延・処理量改善であり、書き込みのマルチプライマリ化ではありません。今回の書き込み中心APIでは、レプリカ追加を障害対策の中心にしません。[Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)、[Read replication](https://developers.cloudflare.com/d1/best-practices/read-replication/)

復旧手順は、書き込み/Consumer停止 → 復元地点・影響範囲確認 → 復元 → 整合性確認 → 必要な再投入 → 再開とします。復元後には、その時刻以降に正常保存・ack済みの問い合わせが失われ得ます。Queueは履歴バックアップではないため、RPOを小さくしたい場合は別途暗号化したエクスポートや保管先を設計します。

Cloudflare全体の障害は同一基盤上のQueueやD1だけでは解消できません。別事業者の静的ミラー・復旧用データを持つ案は、追加コストと個人情報管理の負担を評価して別フェーズとします。

## 6. 障害時の期待動作・監視

| 障害 | 期待する動作 | 監視・対応 |
| --- | --- | --- |
| BE停止 | 作品閲覧は継続。フォーム失敗時は入力保持 | 外部監視、5xx率、前版へ戻す |
| Turnstile停止 | 検証を迂回せず503。GitHubへの代替連絡先を案内 | 検証失敗率・タイムアウト |
| D1一時停止 | Queue導入後は受付継続、Consumerが再試行 | 滞留時間・深さ・DBエラー |
| Queue受付失敗/上限 | 503。受け付けたと偽らない | 送信失敗・操作数・上限接近 |
| Consumerの不正データ | 上限後DLQへ隔離 | DLQ件数と最古メッセージ時刻 |
| DB誤更新 | 書き込みを止め復元 | 復旧手順、復元後の差分照合 |
| Cloudflare広域障害 | 外部の連絡先を利用 | Cloudflare外の監視・連絡手段 |

公開healthは軽い生存確認にとどめます。D1・Queue等の詳細状態は管理用に分離し、公開しません。ログはrequestId、submissionId、処理段階、ステータス、時間を中心にし、本文・メール・トークンを含めません。

目標値は**設計上の仮置き**であり、SLAや実測値ではありません。

- 監視で5分以内の障害検知を目指す。
- Queue保存待ちは通常1分以内を目標とし、5分超で調査する。
- DLQに1件でも入ったら通知する。保持期限より十分早く対応する運用を設ける。
- アプリのロールバックは30分以内を目標に演習する。
- DB復旧のRPO/RTOは演習で測り、保存済みデータの損失許容とともに確定する。

## 7. 実装計画

各フェーズを別PRにし、ステージングで確認してから本番へ反映します。無料枠維持を優先するか、保持時間や運用のためPaidを許容するかはQueues導入前に決めます。

| フェーズ | 実装内容・主な変更先 | 完了条件 |
| --- | --- | --- |
| P0: 現状固定 | 本番設定・権限・公開経路・料金プランを棚卸し。ステージングWorker/D1/Turnstileを分離 | 本番データやSecretを使わず検証可能 |
| P1: 冪等性 | FE ContactForm・両側schema、D1 migration、BE保存処理にsubmissionId追加 | 同時送信・応答喪失後の再送でも1行。異なる本文の同一IDは409 |
| P2: ネットワーク分離 | 既存BEをGateway化。内部受付WorkerとService Bindingを追加。ローカル開発・CIを複数Workerに対応 | 外部から内部Workerへ到達不可。既存公開URLから送信成功 |
| P3: 観測・復旧 | ログ、外部監視、通知先、Time Travel/ロールバック手順 | 障害演習で検知から復旧まで記録できる |
| P4: Queue導入 | producer、非公開Consumer、DLQ、202契約、FE表示、滞留監視 | D1停止中に202受付、復旧後に1件だけ保存、DLQ再投入成功 |
| P5: 必要時のみ拡張 | 独自ドメイン・Access管理画面・VPC・別基盤バックアップを評価 | 費用と運用責任を明確にして個別判断 |

### P2の移行・切り戻し

1. 内部Workerを先にデプロイする。最初は同期D1保存の201契約を維持する。
2. GatewayからService Binding経由で保存できることをステージングで確認する。
3. 内部Workerの公開経路をすべて閉じ、Binding経由だけ成功することを確認する。
4. 本番Gatewayを切り替える。旧Gateway版へのロールバック手順を残す。
5. 安定後にGatewayのD1 Bindingを外す。戻す場合はコードだけでなくBindingも復元する。

### P4の移行・切り戻し

1. UNIQUE制約と冪等処理を先に本番へ導入する。
2. FEを201/202両対応にしてから、Consumer・DLQ・監視を公開する。
3. Queue producerを有効化する。DBへの同期保存とQueue送信の二重書き込みは行わない。
4. 切り戻し時は新規受付を同期保存へ戻し、既存Queueを破棄せずDrainする。
5. Consumerの巻き戻しでも、新旧メッセージ形式とsubmissionIdを処理できる状態を維持する。

### テスト一覧

- 内部Workerのworkers.dev、preview/version URL、Route、Domainへの外部アクセス拒否。
- GatewayからBinding経由の正常処理、Origin不一致、不正トークンの拒否。
- 同一IDの並列送信、内容違い、レスポンス喪失後の再送。
- DB失敗、Queue送信失敗、Consumer例外、保存後ack失敗、DLQ移送と再投入。
- Token期限切れ時の再取得とFE入力保持、201/202の表示。
- 作品・記事の直リンクが引き続き静的配信され、API停止の影響を受けないこと。
- DB復元時に正常受付済みデータの差分を把握できること。

## 8. 実装前に決める事項

- 月額0円を厳守するか、保持期間・監視のための予算を設けるか。
- 問い合わせの保存期間、削除方法、バックアップの保管先。
- 障害通知先と、DLQ保持期限内に対応する担当・手順。
- D1保存まで同期で待つ201契約を維持するか、受付時点の202へ変更するか。

最初の実装範囲は **P0〜P3** を推奨します。公開境界、再送の安全性、復旧手順を先に固め、受付停止の許容時間と費用を判断した後にP4へ進みます。
