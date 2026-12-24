UPDATE portfolios
SET body = REPLACE(
  body,
  '旧詳細ページは現在404のため、内容は旧バックエンドの公開シードを基にしています。',
  ''
)
WHERE id = '2'
  AND instr(body, '旧詳細ページは現在404のため、内容は旧バックエンドの公開シードを基にしています。') > 0;
