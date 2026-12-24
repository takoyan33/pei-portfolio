import { pbkdf2Sync, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !/^[^\s@']+@[^\s@']+\.[^\s@']+$/.test(email))
  throw new Error("メールアドレスを引数に指定してください。");
const password = readFileSync(0, "utf8").replace(/\r?\n$/, "");
if (password.length < 12 || password.length > 1024)
  throw new Error("パスワードは12〜1024文字で指定してください。");
const salt = randomBytes(16);
const hash = pbkdf2Sync(password, salt, 310_000, 32, "sha256");
const encoded = `pbkdf2_sha256$310000$${salt.toString("hex")}$${hash.toString("hex")}`;
console.log(
  `INSERT INTO admin_users(id,email,password_hash,disabled) VALUES('${randomUUID()}','${email}','${encoded}',0);`,
);
