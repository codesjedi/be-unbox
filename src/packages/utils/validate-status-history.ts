import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const limit = Number(process.env.LIMIT || 50);

  const [missingInDepositHistory, latestStateMismatch] = await Promise.all([
    prisma.$queryRaw<Array<{ id: string; tracking_id: string; status: string; last_status_change: Date | null }>>`
      SELECT p.id, p.tracking_id, p.status::text AS status, p.last_status_change
      FROM packages p
      WHERE p.deleted = false
        AND p.status = 'IN_DEPOSIT'
        AND NOT EXISTS (
          SELECT 1
          FROM package_status_changes sc
          WHERE sc.package_id = p.id
            AND sc.to_state = 'IN_DEPOSIT'
        )
      ORDER BY p.last_status_change DESC NULLS LAST
      LIMIT ${limit}
    `,
    prisma.$queryRaw<Array<{ id: string; tracking_id: string; current_status: string; latest_history_state: string | null; latest_history_date: Date | null }>>`
      WITH latest_change AS (
        SELECT DISTINCT ON (sc.package_id)
          sc.package_id,
          sc.to_state::text AS to_state,
          sc.date
        FROM package_status_changes sc
        ORDER BY sc.package_id, sc.date DESC
      )
      SELECT
        p.id,
        p.tracking_id,
        p.status::text AS current_status,
        lc.to_state AS latest_history_state,
        lc.date AS latest_history_date
      FROM packages p
      LEFT JOIN latest_change lc ON lc.package_id = p.id
      WHERE p.deleted = false
        AND (
          lc.package_id IS NULL
          OR lc.to_state IS DISTINCT FROM p.status::text
        )
      ORDER BY p.last_status_change DESC NULLS LAST
      LIMIT ${limit}
    `,
  ]);

  console.log('=== Status History Validation ===');
  console.log(`Missing IN_DEPOSIT history: ${missingInDepositHistory.length}`);
  if (missingInDepositHistory.length) {
    console.table(missingInDepositHistory);
  }

  console.log(`Latest state mismatch: ${latestStateMismatch.length}`);
  if (latestStateMismatch.length) {
    console.table(latestStateMismatch);
  }
}

main()
  .catch((error) => {
    console.error('Validation failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
