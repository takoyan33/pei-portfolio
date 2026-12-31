-- ローカル表示確認専用。実績・経歴・資格・習熟度を示すデータではありません。
-- 本番D1のmigrationsには含めず、--localで明示的に投入してください。
INSERT OR IGNORE INTO portfolios
  (id, title, date, summary, tags, responsibilities, format, body, published)
VALUES
  ('sample-v1-portfolio', 'サンプル：制作実績', '2026-01-01', '公開GETの表示確認用です。',
   '["React","Hono"]', '["設計","実装"]', 'markdown',
   '## サンプル本文' || char(10) || char(10) || 'これは表示確認用の架空の制作実績です。', 1);

INSERT OR IGNORE INTO profile_entries
  (id, kind, start_date, title, description, published)
VALUES
  ('sample-v1-history', 'history', '2025-01', 'サンプル：経歴', '架空の経歴です。', 1),
  ('sample-v1-career', 'career', '2025-02', 'サンプル：職歴', '架空の職歴です。', 1),
  ('sample-v1-license', 'license', '2025-03', 'サンプル：資格', '', 1);

INSERT OR IGNORE INTO profiles
  (id, content, hobbies, favorite_foods, published)
VALUES
  ('sample-v1-profile', 'サンプル：プロフィール本文です。実際の本人情報ではありません。',
   '["ボードゲーム"]', '["ラーメン"]', 1);

INSERT OR IGNORE INTO skills
  (id, category, name, rating, description, icon, work_experience, personal_experience, sort_order, published)
VALUES
  ('sample-v1-front', 'front', 'サンプル：HTML', 2, '表示確認用の説明です。', 'front/html5.svg', 1, 1, 1, 1),
  ('sample-v1-back', 'back', 'サンプル：Hono', 2, '表示確認用の説明です。', 'back/hono.svg', 0, 1, 1, 1),
  ('sample-v1-infra', 'infra', 'サンプル：Cloudflare', 2, '表示確認用の説明です。', 'infra/cloudflare.svg', 0, 1, 1, 1),
  ('sample-v1-other', 'other', 'サンプル：Figma', 2, '表示確認用の説明です。', 'other/figma.svg', 1, 1, 1, 1);
