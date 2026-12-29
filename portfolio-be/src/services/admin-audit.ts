// 管理APIの監査ログ。個人情報（メールアドレス・IP・本文・トークン）は
// 保存せず、イベント種別・リソース・ID・ステータスだけを残す。
// 記録はベストエフォートで、失敗しても本処理（ログイン・更新等）は止めない。
// migration 0024 未適用の環境でも管理API自体は動作する。
export type AdminAuditEventType =
  | "login_success"
  | "login_failure"
  | "logout"
  | "content_create"
  | "content_update";

export type AdminAuditEvent = {
  eventType: AdminAuditEventType;
  resource: string;
  resourceId?: string | null;
  status: number;
};

// IDとして妥当な形式のものだけを保存し、任意の入力文字列を残さない。
function safeResourceId(value: string | null | undefined) {
  return value && /^[a-z0-9-]{1,100}$/.test(value) ? value : null;
}

export async function recordAdminAudit(
  db: D1Database,
  event: AdminAuditEvent,
): Promise<void> {
  try {
    await db
      .prepare(
        "INSERT INTO admin_audit_logs(event_type,resource,resource_id,status) VALUES(?,?,?,?)",
      )
      .bind(
        event.eventType,
        event.resource,
        safeResourceId(event.resourceId),
        event.status,
      )
      .run();
  } catch {
    // 監査ログの記録失敗で本処理を失敗させない。
  }
}
