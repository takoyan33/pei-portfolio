CREATE TABLE portfolios (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  summary TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  responsibilities TEXT NOT NULL DEFAULT '[]',
  thumbnail TEXT,
  format TEXT NOT NULL CHECK (format IN ('markdown', 'text')),
  body TEXT NOT NULL CHECK (length(body) <= 100000),
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1))
);
CREATE INDEX portfolios_public_date ON portfolios(published, date, id);
