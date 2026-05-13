CREATE TYPE "HelgaWebhookAuditUbCodeSource" AS ENUM (
  'CODIGO_CLIENTE',
  'CLIENTE_CODIGO'
);

ALTER TABLE "helga_webhook_audits"
  ADD COLUMN "normalized_ub_code_source" "HelgaWebhookAuditUbCodeSource";
