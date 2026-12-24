-- VoidとCodexを追加する。再実行時は既存の登録内容を保持する。
INSERT OR IGNORE INTO skills
  (id, category, name, rating, description, icon, sort_order, published)
VALUES
  ('front-void', 'front', 'Void', 2, 'ポートフォリオサイトで利用。', 'front/void.svg', 8, 1),
  ('other-codex', 'other', 'Codex', 2, '個人開発で利用し、AIの実験や開発などを行う。', 'other/codex.svg', 8, 1);
