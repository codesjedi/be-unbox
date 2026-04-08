import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { PrismaService } from '@db/prisma/prisma.service';

import { config } from 'src/config';
import { PackageImagesService } from 'src/package-images/package-images.service';
import { HelgaApiService } from './helga-api.service';
import {
  HelgaDigitacionImageRef,
  HelgaDigitacionService,
} from './helga-digitacion.service';
import { HelgaAuthError } from './errors/helga-auth.error';
import { HelgaHistorialItem } from './types/helga-historial.type';

interface SyncOptions {
  packageId: string;
  tracking: string;
  webhookPayload?: any;
}

interface BackfillOptions {
  days?: number;
  batchSize?: number;
}

interface BackfillSummary {
  processed: number;
  synced: number;
  deduplicated: number;
  skipped: number;
  failed: number;
}

@Injectable()
export class HelgaImageSyncService {
  private readonly logger = new Logger(HelgaImageSyncService.name);
  private readonly maxRetries = 3;

  private systemUserIdCache: string | null = null;
  private systemUserChecked = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly helgaApiService: HelgaApiService,
    private readonly packageImagesService: PackageImagesService,
    private readonly helgaDigitacionService: HelgaDigitacionService,
    @Inject(config.KEY) private readonly env: ConfigType<typeof config>,
  ) {}

  async syncPackageImages(options: SyncOptions) {
    const enabled = this.env.helga.imageSyncEnabled !== 'false';
    if (!enabled) {
      return { synced: 0, deduplicated: 0, failed: 0, skipped: 1 };
    }

    const actorId = await this.getSystemUserId();
    if (!actorId) {
      return { synced: 0, deduplicated: 0, failed: 0, skipped: 1 };
    }

    const payloadCandidates = this.extractImageCandidatesFromPayload(options.webhookPayload);

    const payloadResult = await this.trySyncCandidates(
      options.packageId,
      payloadCandidates,
      actorId,
    );

    if (payloadResult.synced > 0 || payloadResult.deduplicated > 0) {
      return payloadResult;
    }

    const historyItems = await this.helgaApiService.getHistorialByTracking(options.tracking);
    const historyCandidates = this.extractImageCandidatesFromHistory(historyItems);
    const historyResult = await this.trySyncCandidates(
      options.packageId,
      historyCandidates,
      actorId,
    );

    if (historyResult.synced > 0 || historyResult.deduplicated > 0) {
      return historyResult;
    }

    return this.trySyncDigitacionFallback(options.packageId, options.tracking, actorId);
  }

  async backfillRecent(options: BackfillOptions = {}): Promise<BackfillSummary> {
    const enabled = this.env.helga.imageSyncEnabled !== 'false';
    if (!enabled) {
      this.logger.warn('[Backfill] HELGA_IMAGE_SYNC_ENABLED=false, skipping run');
      return { processed: 0, synced: 0, deduplicated: 0, skipped: 0, failed: 0 };
    }

    const actorId = await this.getSystemUserId();
    if (!actorId) {
      this.logger.warn('[Backfill] SYSTEM_USER_ID missing/invalid. Skipping run.');
      return { processed: 0, synced: 0, deduplicated: 0, skipped: 0, failed: 0 };
    }

    const days = Number(options.days || 30);
    const batchSize = Number(options.batchSize || this.env.helga.imageBackfillBatch || 100);
    const since = new Date();
    since.setDate(since.getDate() - days);

    const summary: BackfillSummary = {
      processed: 0,
      synced: 0,
      deduplicated: 0,
      skipped: 0,
      failed: 0,
    };

    const processedIds = new Set<string>();

    while (true) {
      const packages = await this.prisma.package.findMany({
        where: {
          deleted: false,
          OR: [{ createdAt: { gte: since } }, { updatedAt: { gte: since } }],
          id: {
            notIn: [...processedIds],
          },
          images: {
            none: {
              deleted: false,
              source: 'HELGA',
            },
          },
        },
        select: {
          id: true,
          trackingId: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
        take: batchSize,
      });

      if (packages.length === 0) break;

      for (const pkg of packages) {
        processedIds.add(pkg.id);
        summary.processed += 1;

        try {
          const historyItems = await this.helgaApiService.getHistorialByTracking(pkg.trackingId);
          const candidates = this.extractImageCandidatesFromHistory(historyItems);

          if (candidates.length === 0) {
            summary.skipped += 1;
            continue;
          }

          const result = await this.trySyncCandidates(pkg.id, candidates, actorId);
          summary.synced += result.synced;
          summary.deduplicated += result.deduplicated;

          if (result.synced === 0 && result.deduplicated === 0) {
            summary.skipped += 1;
          }

          if (result.failed > 0 && result.synced === 0 && result.deduplicated === 0) {
            summary.failed += 1;
          }
        } catch (error) {
          if (error instanceof HelgaAuthError) {
            this.logger.error(
              `[Backfill] Stopping run due to Helga authentication error: ${error.message}`,
            );
            throw error;
          }

          summary.failed += 1;
          this.logger.warn(
            `[Backfill] Failed package ${pkg.trackingId}: ${error.message}`,
          );
        }

        // Throttle to avoid overwhelming Helga APIs during large backfills.
        await this.sleep(120);
      }

    }

    this.logger.log(`[Backfill] Finished with summary: ${JSON.stringify(summary)}`);
    return summary;
  }

  private async trySyncCandidates(
    packageId: string,
    candidates: string[],
    actorId: string,
  ) {
    const summary = { synced: 0, deduplicated: 0, failed: 0, skipped: 0 };

    for (const candidate of candidates) {
      if (await this.packageImagesService.hasImageBySourceRef(packageId, candidate)) {
        summary.deduplicated += 1;
        continue;
      }

      for (let attempt = 1; attempt <= this.maxRetries; attempt += 1) {
        try {
          const downloaded = await this.downloadImage(candidate);
          const uploaded = await this.packageImagesService.uploadFromBuffer(
            packageId,
            downloaded.buffer,
            downloaded.mimeType,
            downloaded.fileName,
            actorId,
            {
              source: 'HELGA',
              sourceRef: downloaded.sourceUrl,
            },
          );

          if (uploaded.created) summary.synced += 1;
          if (uploaded.deduplicated) summary.deduplicated += 1;

          break;
        } catch (error) {
          if (attempt === this.maxRetries) {
            summary.failed += 1;
            this.logger.warn(
              `[Sync] Failed image sync for package ${packageId} after ${attempt} attempts. URL: ${candidate}. Error: ${error.message}`,
            );
            break;
          }

          await this.sleep(attempt * 250);
        }
      }
    }

    if (summary.synced === 0 && summary.deduplicated === 0 && summary.failed === 0) {
      summary.skipped += 1;
    }

    return summary;
  }

  private async trySyncDigitacionFallback(
    packageId: string,
    tracking: string,
    actorId: string,
  ) {
    if (!this.helgaDigitacionService.hasCredentials()) {
      this.logger.warn(
        `[Digitacion] Skipping image fallback for package ${tracking}: missing scraper credentials.`,
      );
      return { synced: 0, deduplicated: 0, failed: 0, skipped: 1 };
    }

    try {
      const refs = await this.helgaDigitacionService.findImageRefsByTracking(tracking);
      return this.trySyncDigitacionRefs(packageId, refs, actorId);
    } catch (error) {
      this.logger.warn(
        `[Digitacion] Failed image fallback for package ${tracking}: ${error.message}`,
      );
      return { synced: 0, deduplicated: 0, failed: 1, skipped: 0 };
    }
  }

  private async trySyncDigitacionRefs(
    packageId: string,
    refs: HelgaDigitacionImageRef[],
    actorId: string,
  ) {
    const summary = { synced: 0, deduplicated: 0, failed: 0, skipped: 0 };

    for (const ref of refs) {
      if (await this.packageImagesService.hasImageBySourceRef(packageId, ref.sourceRef)) {
        summary.deduplicated += 1;
        continue;
      }

      for (let attempt = 1; attempt <= this.maxRetries; attempt += 1) {
        try {
          const uploaded = await this.packageImagesService.uploadFromRemoteUrl(
            packageId,
            ref.imageUrl,
            actorId,
            {
              source: 'HELGA',
              sourceRef: ref.sourceRef,
            },
          );

          if (uploaded.created) summary.synced += 1;
          if (uploaded.deduplicated) summary.deduplicated += 1;
          break;
        } catch (error) {
          if (attempt === this.maxRetries) {
            summary.failed += 1;
            this.logger.warn(
              `[Digitacion] Failed image sync for package ${packageId} after ${attempt} attempts. URL: ${ref.imageUrl}. Error: ${error.message}`,
            );
            break;
          }

          await this.sleep(attempt * 250);
        }
      }
    }

    if (summary.synced === 0 && summary.deduplicated === 0 && summary.failed === 0) {
      summary.skipped += 1;
    }

    return summary;
  }

  private extractImageCandidatesFromPayload(payload: any): string[] {
    if (!payload) return [];

    const candidates: string[] = [];

    const maybeFields = [payload.imagen, payload.image, payload.filename];

    for (const field of maybeFields) {
      candidates.push(...this.helgaApiService.normalizeImageUrls(field));
    }

    const packages = Array.isArray(payload.paquetes) ? payload.paquetes : [];
    for (const pkg of packages) {
      candidates.push(...this.helgaApiService.normalizeImageUrls(pkg?.imagen));
      candidates.push(...this.helgaApiService.normalizeImageUrls(pkg?.filename));
      candidates.push(...this.helgaApiService.normalizeImageUrls(pkg?.image));
    }

    return [...new Set(candidates)];
  }

  private extractImageCandidatesFromHistory(items: HelgaHistorialItem[]): string[] {
    const candidates: string[] = [];

    for (const item of items) {
      candidates.push(...this.helgaApiService.normalizeImageUrls(item.imagen));
    }

    return [...new Set(candidates)];
  }

  private async getSystemUserId() {
    if (this.systemUserChecked) {
      return this.systemUserIdCache;
    }

    this.systemUserChecked = true;

    const systemUserId = process.env.SYSTEM_USER_ID;
    if (!systemUserId) {
      this.logger.warn('SYSTEM_USER_ID is not configured. Image sync is disabled.');
      this.systemUserIdCache = null;
      return null;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: systemUserId },
      select: { id: true, active: true },
    });

    if (!user || !user.active) {
      this.logger.warn(`SYSTEM_USER_ID (${systemUserId}) does not exist or is inactive.`);
      this.systemUserIdCache = null;
      return null;
    }

    this.systemUserIdCache = user.id;
    return user.id;
  }

  private static readonly IMAGE_PAQUETE_PATH = '/casillero/digitacion-paquetes/imagen-paquete/';

  private async downloadImage(url: string) {
    if (
      url.includes(HelgaImageSyncService.IMAGE_PAQUETE_PATH) &&
      this.helgaDigitacionService.hasCredentials()
    ) {
      return this.helgaDigitacionService.downloadImage(url);
    }
    return this.helgaApiService.downloadImage(url);
  }

  private sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
