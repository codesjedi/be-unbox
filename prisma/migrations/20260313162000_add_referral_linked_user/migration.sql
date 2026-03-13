ALTER TABLE "referrals"
ADD COLUMN "linked_user_id" UUID;

ALTER TABLE "referrals"
ADD CONSTRAINT "referrals_linked_user_id_fkey"
FOREIGN KEY ("linked_user_id")
REFERENCES "users"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

CREATE UNIQUE INDEX "referrals_linked_user_id_key"
ON "referrals"("linked_user_id");
