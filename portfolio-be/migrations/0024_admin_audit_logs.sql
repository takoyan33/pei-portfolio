-- 管理APIの監査ログ。個人情報（メールアドレス・IP・本文・トークン）は
-- 保存せず、イベント種別・リソース・ID・ステータスだけを残す。
-- 記録はアプリ側でベストエフォートとし、失敗しても本処理は止めない。
CREATE TABLE admin_audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'login_success',
      'login_failure',
      'logout',
      'content_create',
      'content_update'
    )
  ),
  resource TEXT NOT NULL,
  resource_id TEXT,
  status INTEGER NOT NULL CHECK (status BETWEEN 100 AND 599),
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX admin_audit_logs_created_at ON admin_audit_logs(created_at);
