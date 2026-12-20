-- スキルの経験年数を更新し、説明の残りを保持する。
UPDATE skills
SET description = replace(description, '経験年数：半年', '経験年数：2年')
WHERE id = 'other-6' AND name = 'Claude Code';

UPDATE skills
SET description = replace(description, '経験年数：半年', '経験年数：1年半')
WHERE id = 'other-7' AND name = 'Cursor';
