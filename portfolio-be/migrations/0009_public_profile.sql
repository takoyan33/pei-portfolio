-- 公開用に提供済みの本人プロフィール。ローカル専用サンプルとは分けて管理する。
INSERT OR IGNORE INTO profiles
  (id, content, hobbies, favorite_foods, published)
VALUES
  (
    'pei',
    '神奈川在住の社会人3年目のエンジニア。' || char(10) || char(10) ||
    '大学在学中にプログラミングに興味を持ち、HTML/CSSから学習を始めました。文系大学を卒業後、フロントエンドエンジニアとしてWebサイトやWebシステムの構築をしています。' || char(10) || char(10) ||
    '現在はReactやVueを中心に、フロントエンド技術の向上を目指しています。',
    '["ボードゲーム","ギター"]',
    '["豚丼","山岡家のラーメン🍜"]',
    1
  );
