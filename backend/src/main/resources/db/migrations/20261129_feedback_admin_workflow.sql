-- Apply before enabling the account-linked feedback form and admin workflow.
BEGIN;

ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS account_id UUID;
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS user_email VARCHAR(254);
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS page_url VARCHAR(500);
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'NEW';

CREATE INDEX IF NOT EXISTS idx_feedbacks_status_created_at
    ON feedbacks (status, created_at DESC);

COMMIT;
