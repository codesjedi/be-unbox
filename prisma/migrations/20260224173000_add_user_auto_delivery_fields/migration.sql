ALTER TABLE "users"
  ADD COLUMN "auto_delivery_enabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "auto_delivery_address_id" UUID,
  ADD COLUMN "auto_delivery_schedule_start_hour" INTEGER,
  ADD COLUMN "auto_delivery_schedule_end_hour" INTEGER;

ALTER TABLE "users"
  ADD CONSTRAINT "users_auto_delivery_address_id_fkey"
  FOREIGN KEY ("auto_delivery_address_id")
  REFERENCES "user_addresses"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;
