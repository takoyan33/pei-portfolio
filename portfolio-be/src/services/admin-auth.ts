// 管理者認証。パスワードはPBKDF2、セッショントークンと試行制限キーは
// SHA-256ハッシュのみをDBに保存し、平文・個人情報を残さない。
// 管理API自体の有効化はGateway側（ADMIN_API_ENABLED）で制御する。
const encoder = new TextEncoder();
// 新規ハッシュは600,000回（OWASP推奨）。旧310,000回のハッシュも
// ログイン検証では受け付け、成功時に600,000回で再ハッシュして移行する。
const pbkdf2Iterations = 600_000;
const legacyPbkdf2Iterations = 310_000;
const sessionSeconds = 60 * 60;
const attemptWindowSeconds = 15 * 60;
const maxAttempts = 5;
const dummyHash = `pbkdf2_sha256$${pbkdf2Iterations}$${"00".repeat(16)}$${"00".repeat(32)}`;

export type AdminUser = { id: string; email: string };
export type AuthErrorCode =
  | "INVALID_CREDENTIALS"
  | "RATE_LIMIT"
  | "UNAVAILABLE";

export class AuthError extends Error {
  constructor(readonly code: AuthErrorCode) {
    super(code);
  }
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

async function digest(value: string) {
  return hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", encoder.encode(value)),
    ),
  );
}

async function derive(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
) {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt, iterations },
      material,
      256,
    ),
  );
}

export async function createPasswordHash(password: string) {
  if (password.length < 12 || password.length > 1024)
    throw new Error("パスワードは12〜1024文字で設定してください。");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2_sha256$${pbkdf2Iterations}$${hex(salt)}$${hex(await derive(password, salt, pbkdf2Iterations))}`;
}

// 比較は全文字を走査して行い、応答時間から一致位置を推測されにくくする。
async function verifyPassword(password: string, encoded: string) {
  const match = /^pbkdf2_sha256\$(\d+)\$([0-9a-f]{32})\$([0-9a-f]{64})$/.exec(
    encoded,
  );
  if (!match) return false;
  const iterations = Number(match[1]);
  if (iterations < legacyPbkdf2Iterations || iterations > 1_000_000)
    return false;
  const salt = Uint8Array.from(match[2].match(/../g) ?? [], (byte) =>
    Number.parseInt(byte, 16),
  );
  const actual = hex(await derive(password, salt, iterations));
  let difference = 0;
  for (let index = 0; index < actual.length; index++)
    difference |= actual.charCodeAt(index) ^ match[3].charCodeAt(index);
  return difference === 0;
}

function storedIterations(encoded: string) {
  const match = /^pbkdf2_sha256\$(\d+)\$/.exec(encoded);
  return match ? Number(match[1]) : 0;
}

type LoginRow = {
  id: string;
  email: string;
  password_hash: string;
  disabled: number;
};

// ログイン試行はメール・IPの両方で数え、上限を超えたら止める。
// 存在しないユーザーでもダミーハッシュで検証し、応答差で有無を漏らさない。
export async function loginAdmin(
  db: D1Database,
  email: string,
  password: string,
  clientIp: string,
) {
  const normalizedEmail = email.trim().toLowerCase();
  const now = Math.floor(Date.now() / 1000);
  const keys = await Promise.all([
    digest(`email:${normalizedEmail}`),
    digest(`ip:${clientIp.slice(0, 100)}`),
  ]);
  try {
    for (const key of keys) {
      await db
        .prepare(
          `INSERT INTO admin_login_attempts(key_hash, attempts, window_start)
           VALUES(?, 1, ?)
           ON CONFLICT(key_hash) DO UPDATE SET
             attempts = CASE WHEN window_start <= ? THEN 1 ELSE attempts + 1 END,
             window_start = CASE WHEN window_start <= ? THEN excluded.window_start ELSE window_start END`,
        )
        .bind(key, now, now - attemptWindowSeconds, now - attemptWindowSeconds)
        .run();
    }
    const counts = await Promise.all(
      keys.map(async (key) => {
        const result = await db
          .prepare(
            "SELECT attempts FROM admin_login_attempts WHERE key_hash = ?",
          )
          .bind(key)
          .all<{ attempts: number }>();
        return result.results[0]?.attempts ?? maxAttempts + 1;
      }),
    );
    if (counts.some((count) => count > maxAttempts))
      throw new AuthError("RATE_LIMIT");

    const users = await db
      .prepare(
        "SELECT id,email,password_hash,disabled FROM admin_users WHERE email = ? LIMIT 1",
      )
      .bind(normalizedEmail)
      .all<LoginRow>();
    const user = users.results[0];
    const valid = await verifyPassword(
      password,
      user?.password_hash ?? dummyHash,
    );
    if (user?.disabled !== 0 || !valid)
      throw new AuthError("INVALID_CREDENTIALS");

    // 旧反復回数のハッシュはログイン成功時に現行の回数で再ハッシュする。
    // 失敗してもログイン自体は止めず、次回ログインで再試行する。
    if (storedIterations(user.password_hash) < pbkdf2Iterations) {
      try {
        await db
          .prepare("UPDATE admin_users SET password_hash = ? WHERE id = ?")
          .bind(await createPasswordHash(password), user.id)
          .run();
      } catch {
        // 再ハッシュ失敗は次回ログイン時に再試行する。
      }
    }
    const token = btoa(
      String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))),
    )
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replaceAll("=", "");
    const expiresAt = now + sessionSeconds;
    await db
      .prepare(
        "INSERT INTO admin_sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)",
      )
      .bind(await digest(token), user.id, expiresAt, now)
      .run();
    for (const key of keys)
      await db
        .prepare("DELETE FROM admin_login_attempts WHERE key_hash = ?")
        .bind(key)
        .run();
    return {
      token,
      expiresAt: new Date(expiresAt * 1000).toISOString(),
      user: { id: user.id, email: user.email },
    };
  } catch (error) {
    if (error instanceof AuthError) throw error;
    throw new AuthError("UNAVAILABLE");
  }
}

// セッションは期限内かつ無効化されていないユーザーのものだけ有効とする。
export async function validateAdmin(
  db: D1Database,
  authorization: string | undefined,
): Promise<AdminUser | null> {
  const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(authorization ?? "");
  if (!match) return null;
  try {
    const result = await db
      .prepare(
        `SELECT u.id, u.email FROM admin_sessions AS s
         JOIN admin_users AS u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ? AND u.disabled = 0
         LIMIT 1`,
      )
      .bind(await digest(match[1]), Math.floor(Date.now() / 1000))
      .all<AdminUser>();
    return result.results[0] ?? null;
  } catch {
    throw new AuthError("UNAVAILABLE");
  }
}

// ログアウトはセッション行を削除してトークンを即時失効させる。
// 無効・期限切れ・無効化済みユーザーのトークンはnullを返す。
export async function logoutAdmin(
  db: D1Database,
  authorization: string | undefined,
): Promise<AdminUser | null> {
  const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(authorization ?? "");
  if (!match) return null;
  try {
    const tokenHash = await digest(match[1]);
    const result = await db
      .prepare(
        `SELECT u.id, u.email FROM admin_sessions AS s
         JOIN admin_users AS u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ? AND u.disabled = 0
         LIMIT 1`,
      )
      .bind(tokenHash, Math.floor(Date.now() / 1000))
      .all<AdminUser>();
    const user = result.results[0];
    if (!user) return null;
    await db
      .prepare("DELETE FROM admin_sessions WHERE token_hash = ?")
      .bind(tokenHash)
      .run();
    return user;
  } catch {
    throw new AuthError("UNAVAILABLE");
  }
}

export async function purgeAdminAuth(db: D1Database) {
  const now = Math.floor(Date.now() / 1000);
  try {
    const sessions = await db
      .prepare("DELETE FROM admin_sessions WHERE expires_at <= ?")
      .bind(now)
      .run();
    const attempts = await db
      .prepare("DELETE FROM admin_login_attempts WHERE window_start <= ?")
      .bind(now - attemptWindowSeconds)
      .run();
    return {
      sessions: sessions.meta.changes,
      attempts: attempts.meta.changes,
    };
  } catch {
    throw new AuthError("UNAVAILABLE");
  }
}
