-- 誤字・表記ゆれの修正
-- PhotoShop -> Photoshop（経歴の説明文）
-- To You Design(ポートフォリオサイト) の半角括弧を全角括弧に統一
UPDATE profile_entries
SET description = REPLACE(description, 'PhotoShopなど', 'Photoshopなど')
WHERE description LIKE '%PhotoShopなど%';

UPDATE portfolios
SET title = 'To You Design（ポートフォリオサイト）'
WHERE id = '3' AND title = 'To You Design(ポートフォリオサイト)';
