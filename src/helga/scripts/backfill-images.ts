import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';

import { AppModule } from 'src/app.module';
import { HelgaImageSyncService } from '../helga-image-sync.service';

function getArgValue(name: string, fallback: number) {
  const arg = process.argv.find((item) => item.startsWith(`--${name}=`));
  if (!arg) return fallback;

  const raw = arg.split('=')[1];
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : fallback;
}

async function bootstrap() {
  const days = getArgValue('days', 30);
  const batch = getArgValue('batch', 100);

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'warn', 'error'],
  });

  try {
    const service = app.get(HelgaImageSyncService);
    const summary = await service.backfillRecent({
      days,
      batchSize: batch,
    });

    console.log('[HelgaImagesBackfill] Summary:', summary);
    process.exitCode = summary.failed > 0 ? 1 : 0;
  } catch (error) {
    console.error('[HelgaImagesBackfill] Fatal error:', error);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

bootstrap();
