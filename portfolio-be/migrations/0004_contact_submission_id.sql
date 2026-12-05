ALTER TABLE contacts ADD COLUMN submission_id TEXT;
CREATE UNIQUE INDEX contacts_submission_id_unique ON contacts(submission_id);
