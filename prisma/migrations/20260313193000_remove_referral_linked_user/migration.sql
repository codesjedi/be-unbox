DROP INDEX IF EXISTS "referrals_linked_user_id_key";

ALTER TABLE "referrals"
DROP CONSTRAINT IF EXISTS "referrals_linked_user_id_fkey";

ALTER TABLE "referrals"
DROP COLUMN IF EXISTS "linked_user_id";
