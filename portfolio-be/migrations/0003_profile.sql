CREATE TABLE profile_entries (
 id TEXT PRIMARY KEY NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('history','career','license')),
 start_date TEXT NOT NULL CHECK(start_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]' AND substr(start_date,6,2) BETWEEN '01' AND '12'),
 end_date TEXT CHECK(end_date IS NULL OR (end_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]' AND substr(end_date,6,2) BETWEEN '01' AND '12' AND end_date >= start_date)),
 title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 200),
 description TEXT NOT NULL DEFAULT '' CHECK(length(description)<=10000),
 published INTEGER NOT NULL DEFAULT 0 CHECK(published IN (0,1))
);
CREATE INDEX profile_public_kind_date ON profile_entries(published,kind,start_date,id);
