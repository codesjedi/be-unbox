-- Enums
ALTER TYPE "ReferralCommissionState" ADD VALUE IF NOT EXISTS 'NOT_APPLICABLE';

CREATE TYPE "CommissionCurrency" AS ENUM ('USD');
CREATE TYPE "CommissionLiquidationStatus" AS ENUM ('PENDING', 'PAID');

-- Sales snapshot fields
ALTER TABLE "sales"
  ADD COLUMN "commission_referral_id" UUID,
  ADD COLUMN "commission_rate_per_kg" DOUBLE PRECISION,
  ADD COLUMN "commission_currency" "CommissionCurrency" NOT NULL DEFAULT 'USD',
  ADD COLUMN "commission_calculated_at" TIMESTAMP(3);

ALTER TABLE "sales"
  ADD CONSTRAINT "sales_commission_referral_id_fkey"
  FOREIGN KEY ("commission_referral_id")
  REFERENCES "referrals"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;

CREATE INDEX "sales_commission_referral_id_created_at_commission_state_idx"
  ON "sales"("commission_referral_id", "created_at", "commission_state");

-- Commission rates
CREATE TABLE "referral_commission_rates" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "referral_id" UUID NOT NULL,
  "commission_per_kg" DOUBLE PRECISION NOT NULL,
  "currency" "CommissionCurrency" NOT NULL DEFAULT 'USD',
  "valid_from" TIMESTAMP(3) NOT NULL,
  "valid_to" TIMESTAMP(3) NOT NULL,
  "created_by" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "referral_commission_rates_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "referral_commission_rates"
  ADD CONSTRAINT "referral_commission_rates_referral_id_fkey"
  FOREIGN KEY ("referral_id") REFERENCES "referrals"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "referral_commission_rates"
  ADD CONSTRAINT "referral_commission_rates_created_by_fkey"
  FOREIGN KEY ("created_by") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "referral_commission_rates_referral_id_valid_from_valid_to_idx"
  ON "referral_commission_rates"("referral_id", "valid_from", "valid_to");

-- Monthly liquidations
CREATE TABLE "commission_liquidations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "month" TIMESTAMP(3) NOT NULL,
  "commission_referral_id" UUID NOT NULL,
  "total_sales" INTEGER NOT NULL DEFAULT 0,
  "total_clients" INTEGER NOT NULL DEFAULT 0,
  "total_kg" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "total_commission" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "currency" "CommissionCurrency" NOT NULL DEFAULT 'USD',
  "status" "CommissionLiquidationStatus" NOT NULL DEFAULT 'PENDING',
  "paid_at" TIMESTAMP(3),
  "paid_by" UUID,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "commission_liquidations_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "commission_liquidations"
  ADD CONSTRAINT "commission_liquidations_commission_referral_id_fkey"
  FOREIGN KEY ("commission_referral_id") REFERENCES "referrals"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "commission_liquidations"
  ADD CONSTRAINT "commission_liquidations_paid_by_fkey"
  FOREIGN KEY ("paid_by") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE UNIQUE INDEX "commission_liquidations_month_commission_referral_id_key"
  ON "commission_liquidations"("month", "commission_referral_id");

CREATE INDEX "commission_liquidations_month_status_idx"
  ON "commission_liquidations"("month", "status");

-- Liquidation sales
CREATE TABLE "commission_liquidation_sales" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "liquidation_id" UUID NOT NULL,
  "sale_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "commission_liquidation_sales_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "commission_liquidation_sales"
  ADD CONSTRAINT "commission_liquidation_sales_liquidation_id_fkey"
  FOREIGN KEY ("liquidation_id") REFERENCES "commission_liquidations"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "commission_liquidation_sales"
  ADD CONSTRAINT "commission_liquidation_sales_sale_id_fkey"
  FOREIGN KEY ("sale_id") REFERENCES "sales"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "commission_liquidation_sales_sale_id_key"
  ON "commission_liquidation_sales"("sale_id");

CREATE INDEX "commission_liquidation_sales_liquidation_id_idx"
  ON "commission_liquidation_sales"("liquidation_id");
