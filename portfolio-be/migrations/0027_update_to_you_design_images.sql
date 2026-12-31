-- To You Design（id=3）の概要・機能画像を最新版に更新する。
-- 旧ポートフォリオ（to-you-design）側の portfolio_about3.png /
-- portfolio_function3.png が最新のため、PNG埋め込みSVGとして
-- FEアセットに追加し、本文の画像パスを差し替える。
UPDATE portfolios
SET body = REPLACE(
  REPLACE(body, '/images/portfolio/portfolio_about3.png', '/images/portfolio/portfolio_about3-v2.svg'),
  '/images/portfolio/portfolio_function3.png', '/images/portfolio/portfolio_function3-v2.svg'
)
WHERE id = '3';
