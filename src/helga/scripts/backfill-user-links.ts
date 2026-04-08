import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { PrismaService } from '@db/prisma/prisma.service';
import { HelgaDigitacionService } from '../helga-digitacion.service';

function getArgValue(name: string, fallback: number) {
  const arg = process.argv.find((item) => item.startsWith(`--${name}=`));
  if (!arg) return fallback;

  const raw = arg.split('=')[1];
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : fallback;
}

function hasFlag(name: string) {
  return process.argv.includes(`--${name}`);
}

type Outcome = 'linked' | 'helga_not_found' | 'user_not_found' | 'user_inactive' | 'code_not_resolved' | 'error';

async function bootstrap() {
  const days = getArgValue('days', 90);
  const batchSize = getArgValue('batch', 50);
  const dryRun = hasFlag('dry-run');

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);

  const { ConsolidatedPackageSyncCliModule } = await import(
    './consolidated-package-sync.module'
  );

  const app = await NestFactory.createApplicationContext(
    ConsolidatedPackageSyncCliModule,
    { logger: ['log', 'warn', 'error'] },
  );

  try {
    const prisma = app.get(PrismaService);
    const helga = app.get(HelgaDigitacionService);

    const packages = await prisma.package.findMany({
      where: {
        userId: null,
        deleted: false,
        createdAt: { gte: cutoff },
      },
      select: { id: true, trackingId: true },
      orderBy: { createdAt: 'desc' },
    });

    console.log(
      `[BackfillUserLinks] Found ${packages.length} packages with userId=null (last ${days} days). dry-run=${dryRun}`,
    );

    const summary: Record<Outcome, number> = {
      linked: 0,
      helga_not_found: 0,
      user_not_found: 0,
      user_inactive: 0,
      code_not_resolved: 0,
      error: 0,
    };

    for (let i = 0; i < packages.length; i += batchSize) {
      const batch = packages.slice(i, i + batchSize);

      for (const pkg of batch) {
        let outcome: Outcome;

        try {
          const details = await helga.findPackageDetailsByTracking(pkg.trackingId);

          if (!details) {
            outcome = 'helga_not_found';
          } else {
            const code = details.normalizedUbCode;

            if (!code) {
              outcome = 'code_not_resolved';
            } else {
              const user = await prisma.user.findUnique({
                where: { code },
                select: { id: true, active: true },
              });

              if (!user) {
                outcome = 'user_not_found';
              } else if (!user.active) {
                outcome = 'user_inactive';
              } else {
                if (!dryRun) {
                  await prisma.package.update({
                    where: { id: pkg.id },
                    data: { userId: user.id },
                  });
                }
                outcome = 'linked';
              }
            }
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          console.error(
            `[BackfillUserLinks] Error processing ${pkg.trackingId}: ${message}`,
          );
          outcome = 'error';
        }

        summary[outcome] += 1;
        console.log(
          `[BackfillUserLinks] ${i + batch.indexOf(pkg) + 1}/${packages.length} ${pkg.trackingId} -> ${outcome}`,
        );
      }
    }

    console.log('[BackfillUserLinks] Summary:', summary);
    process.exitCode = summary.error > 0 ? 1 : 0;
  } catch (error) {
    console.error('[BackfillUserLinks] Fatal error:', error);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

bootstrap();
