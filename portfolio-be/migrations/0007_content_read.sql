CREATE TABLE profiles (
  id TEXT PRIMARY KEY NOT NULL,
  content TEXT NOT NULL CHECK (length(content) <= 10000),
  hobbies TEXT NOT NULL DEFAULT '[]',
  favorite_foods TEXT NOT NULL DEFAULT '[]',
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1))
);
CREATE INDEX profiles_public ON profiles(published, id);

CREATE TABLE skills (
  id TEXT PRIMARY KEY NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('front', 'back', 'infra', 'other')),
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 100),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 0 AND 4),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 2000),
  icon TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1))
);
CREATE INDEX skills_public_order ON skills(published, category, sort_order, id);
