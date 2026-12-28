// 問い合わせ入力の検証スキーマ。Gateway用はTurnstileトークンを含み、
// 内部Worker保存用はトークンを除いた形にして、秘密情報をDBへ渡さない。
import * as v from "valibot";
export const storedContactSchema = v.object({
  submissionId: v.pipe(v.string(), v.uuid()),
  name: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1, "お名前を入力してください"),
    v.maxLength(80),
  ),
  email: v.pipe(
    v.string(),
    v.trim(),
    v.email("メールアドレスを確認してください"),
    v.maxLength(254),
  ),
  message: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(10, "10文字以上で入力してください"),
    v.maxLength(5000),
  ),
});
export const contactSchema = v.object({
  ...storedContactSchema.entries,
  turnstileToken: v.pipe(
    v.string(),
    v.minLength(1, "確認を完了してください"),
    v.maxLength(2048),
  ),
});
