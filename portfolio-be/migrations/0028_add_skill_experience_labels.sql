-- スキルに実務経験・個人開発経験の区分を追加する。
-- 区分はnextjs-portfolio（to-you-design）側のwork_experience / personal_experience
-- （2026-12-31時点の現行値）に合わせ、全27件へ設定する。
ALTER TABLE skills ADD COLUMN work_experience INTEGER NOT NULL DEFAULT 0;
ALTER TABLE skills ADD COLUMN personal_experience INTEGER NOT NULL DEFAULT 0;

-- 実務＋個人開発（12件）
UPDATE skills SET work_experience = 1, personal_experience = 1
WHERE id IN (
  'front-1', 'front-2', 'front-3', 'front-4', 'front-5', 'front-6',
  'front-7', 'infra-1', 'other-1', 'other-2', 'other-5', 'other-3'
);

-- 実務のみ（3件）
UPDATE skills SET work_experience = 1, personal_experience = 0
WHERE id IN ('other-6', 'other-atlassian', 'other-4');

-- 個人開発のみ（12件）
UPDATE skills SET work_experience = 0, personal_experience = 1
WHERE id IN (
  'front-void', 'back-1', 'back-2', 'back-3', 'back-4', 'back-5',
  'back-6', 'infra-2', 'infra-3', 'infra-4', 'other-codex', 'other-7'
);
