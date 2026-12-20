-- VoidとCodexを追加する。再実行時は既存の登録内容を保持する。
INSERT OR IGNORE INTO skills
  (id, category, name, rating, description, icon, sort_order, published)
VALUES
  ('front-void', 'front', 'Void', 2, 'Voidを利用したReactの静的ページ生成と画面実装。', 'front/void.svg', 8, 1),
  ('other-codex', 'other', 'Codex', 2, 'Codexを利用した実装、テスト、コードレビュー。', 'other/codex.svg', 8, 1);
