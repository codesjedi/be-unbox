-- Regularizacion manual de ventas "A VERIFICAR" -> "VERIFICADO"
-- Fecha de corte local: 2026-02-26 23:59:00 America/Asuncion
-- DB objetivo: PostgreSQL
--
-- IMPORTANTE:
-- 1) Ejecutar primero el bloque DRY-RUN (solo SELECT) para validar alcance.
-- 2) Luego ejecutar el bloque transaccional de UPDATE.
-- 3) El script es idempotente: re-ejecuciones no deben producir cambios relevantes.

/* ============================================================================
 DRY-RUN / PRE-CHECK (solo lectura)
 ============================================================================ */

-- Conteo de ventas objetivo (pendientes hasta la fecha de corte)
WITH params AS (
  SELECT (TIMESTAMP '2026-02-26 23:59:00' AT TIME ZONE 'America/Asuncion') AS cutoff_utc
),
target_sales AS (
  SELECT s.id, s.created_at
  FROM sales s
  CROSS JOIN params p
  WHERE s.paid = false
    AND s.created_at <= p.cutoff_utc
)
SELECT
  (SELECT cutoff_utc FROM params) AS cutoff_utc,
  COUNT(*) AS target_sales_count
FROM target_sales;

-- Muestra de 10 ventas objetivo para inspeccion manual
WITH params AS (
  SELECT (TIMESTAMP '2026-02-26 23:59:00' AT TIME ZONE 'America/Asuncion') AS cutoff_utc
)
SELECT s.id, s.created_at, s.paid, s.paid_at
FROM sales s
CROSS JOIN params p
WHERE s.paid = false
  AND s.created_at <= p.cutoff_utc
ORDER BY s.created_at DESC
LIMIT 10;


/* ============================================================================
 EJECUCION REAL (UPDATE)
 ============================================================================ */

BEGIN;

WITH params AS (
  SELECT (TIMESTAMP '2026-02-26 23:59:00' AT TIME ZONE 'America/Asuncion') AS cutoff_utc
),
target_sales AS (
  SELECT s.id
  FROM sales s
  CROSS JOIN params p
  WHERE s.paid = false
    AND s.created_at <= p.cutoff_utc
),
updated_payments AS (
  UPDATE sale_payments sp
  SET verified = true
  WHERE sp."saleId" IN (SELECT id FROM target_sales)
    AND sp.verified = false
  RETURNING sp.id
),
updated_sales AS (
  UPDATE sales s
  SET paid = true,
      paid_at = NOW()
  WHERE s.id IN (SELECT id FROM target_sales)
    AND s.paid = false
  RETURNING s.id
),
updated_deliveries AS (
  UPDATE deliveries d
  SET payment_verified = true,
      user_payment = 'PAID'
  WHERE d.id IN (
    SELECT DISTINCT sd.delivery_id
    FROM sale_deliveries sd
    WHERE sd.sale_id IN (SELECT id FROM target_sales)
  )
  RETURNING d.id
)
SELECT
  (SELECT cutoff_utc FROM params) AS cutoff_utc,
  (SELECT COUNT(*) FROM target_sales) AS target_sales_count,
  (SELECT COUNT(*) FROM updated_payments) AS updated_payments_count,
  (SELECT COUNT(*) FROM updated_sales) AS updated_sales_count,
  (SELECT COUNT(*) FROM updated_deliveries) AS updated_deliveries_count;

COMMIT;


/* ============================================================================
 POST-CHECK (solo lectura)
 ============================================================================ */

-- Debe devolver 0: ventas pendientes antes o en el corte
WITH params AS (
  SELECT (TIMESTAMP '2026-02-26 23:59:00' AT TIME ZONE 'America/Asuncion') AS cutoff_utc
)
SELECT COUNT(*) AS pending_sales_after_run
FROM sales s
CROSS JOIN params p
WHERE s.paid = false
  AND s.created_at <= p.cutoff_utc;

-- Debe devolver 0: pagos no verificados de ventas antes o en el corte
WITH params AS (
  SELECT (TIMESTAMP '2026-02-26 23:59:00' AT TIME ZONE 'America/Asuncion') AS cutoff_utc
)
SELECT COUNT(*) AS unverified_payments_after_run
FROM sale_payments sp
JOIN sales s ON s.id = sp."saleId"
CROSS JOIN params p
WHERE s.created_at <= p.cutoff_utc
  AND s.paid = true
  AND sp.verified = false;
