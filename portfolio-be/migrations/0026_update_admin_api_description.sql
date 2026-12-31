-- 制作実績「新ポートフォリオサイト」の比較文を実態に合わせる。
-- 管理APIは本番有効化済み（認証・監査ログ付き）のため、「本番無効化」の記述を置き換える。
-- LIKEの長い日本語パターンはD1で "LIKE or GLOB pattern too complex" になるため使わない。
-- 対象はidで特定し、置換対象がなければREPLACEは無変更で終わる。
UPDATE portfolios
SET body = REPLACE(body, '管理APIの本番無効化、Turnstile、セキュリティヘッダーを備えています', '認証・監査ログ付きの管理API、Turnstile、セキュリティヘッダーを備えています')
WHERE id = '9';
