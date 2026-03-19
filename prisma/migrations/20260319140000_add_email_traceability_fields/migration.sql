CREATE TYPE "EmailFlowType" AS ENUM (
  'UNKNOWN',
  'FORGOT_PASSWORD',
  'RECEIVED_PACKAGE',
  'PACKAGE_IN_DEPOSIT',
  'PACKAGE_IN_DEPOSIT_AUTO_DELIVERY',
  'PACKAGE_DELETED',
  'PACKAGE_ADDITIONAL_COST',
  'INVOICE',
  'INACTIVE_CUSTOMER_REACTIVATION',
  'BULK_CAMPAIGN'
);

CREATE TYPE "EmailTriggerSource" AS ENUM (
  'UNKNOWN',
  'AUTH',
  'WEBHOOK',
  'API',
  'PACKAGE_STATE_CHANGE',
  'CRON'
);

ALTER TABLE "email_messages"
  ADD COLUMN "template_slug" TEXT NOT NULL DEFAULT 'unknown',
  ADD COLUMN "flow_type" "EmailFlowType" NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN "trigger_source" "EmailTriggerSource" NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN "user_id" UUID,
  ADD COLUMN "package_id" UUID,
  ADD COLUMN "delivery_id" UUID,
  ADD COLUMN "sale_id" UUID,
  ADD COLUMN "invoice_id" UUID,
  ADD COLUMN "additional_cost_id" UUID,
  ADD COLUMN "metadata" JSONB;

ALTER TABLE "email_messages"
  ADD CONSTRAINT "email_messages_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "email_messages"
  ADD CONSTRAINT "email_messages_package_id_fkey"
  FOREIGN KEY ("package_id") REFERENCES "packages"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "email_messages"
  ADD CONSTRAINT "email_messages_delivery_id_fkey"
  FOREIGN KEY ("delivery_id") REFERENCES "deliveries"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "email_messages"
  ADD CONSTRAINT "email_messages_sale_id_fkey"
  FOREIGN KEY ("sale_id") REFERENCES "sales"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "email_messages"
  ADD CONSTRAINT "email_messages_invoice_id_fkey"
  FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "email_messages"
  ADD CONSTRAINT "email_messages_additional_cost_id_fkey"
  FOREIGN KEY ("additional_cost_id") REFERENCES "package_additional_costs"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "email_messages_template_slug_idx"
  ON "email_messages"("template_slug");

CREATE INDEX "email_messages_flow_type_created_at_idx"
  ON "email_messages"("flow_type", "created_at");

CREATE INDEX "email_messages_user_id_idx"
  ON "email_messages"("user_id");

CREATE INDEX "email_messages_package_id_idx"
  ON "email_messages"("package_id");

CREATE INDEX "email_messages_delivery_id_idx"
  ON "email_messages"("delivery_id");
