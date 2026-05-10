CREATE TYPE "HelgaWebhookAuditProcessingStatus" AS ENUM (
  'RECEIVED',
  'PROCESSED',
  'FAILED'
);

CREATE TYPE "HelgaWebhookAuditRelationshipStatus" AS ENUM (
  'LINKED',
  'LINKED_INACTIVE_USER',
  'NOT_LINKED_CODE_NOT_RESOLVED',
  'NOT_LINKED_USER_NOT_FOUND',
  'ERROR'
);

CREATE TYPE "HelgaWebhookAuditNotificationStatus" AS ENUM (
  'SENT',
  'FAILED',
  'SKIPPED_EXISTING_PACKAGE',
  'SKIPPED_USER_NOT_LINKED',
  'SKIPPED_INACTIVE_USER',
  'SKIPPED_PROCESSING_ERROR'
);

CREATE TABLE "helga_webhook_audits" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "payload" JSONB NOT NULL,
  "request_ip" TEXT,
  "user_agent" TEXT,
  "x_forwarded_for" TEXT,
  "content_type" TEXT,
  "tracking" TEXT,
  "raw_client_code" TEXT,
  "normalized_ub_code" TEXT,
  "package_id" UUID,
  "package_customer_id" UUID,
  "resolved_user_id" UUID,
  "processing_status" "HelgaWebhookAuditProcessingStatus" NOT NULL DEFAULT 'RECEIVED',
  "relationship_status" "HelgaWebhookAuditRelationshipStatus",
  "notification_status" "HelgaWebhookAuditNotificationStatus",
  "error_message" TEXT,
  "processed_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "helga_webhook_audits_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "helga_webhook_audits_created_at_idx"
  ON "helga_webhook_audits" ("created_at");

CREATE INDEX "helga_webhook_audits_tracking_idx"
  ON "helga_webhook_audits" ("tracking");

CREATE INDEX "helga_webhook_audits_processing_status_idx"
  ON "helga_webhook_audits" ("processing_status");

CREATE INDEX "helga_webhook_audits_relationship_status_idx"
  ON "helga_webhook_audits" ("relationship_status");
