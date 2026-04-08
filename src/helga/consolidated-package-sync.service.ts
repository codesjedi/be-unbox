import { Injectable } from '@nestjs/common';
import { PackageStates, Prisma } from '@prisma/client';
import { parse } from 'csv-parse/sync';

import { PrismaService } from '@db/prisma/prisma.service';
import { SettingsService } from 'src/settings/settings.service';
import { HelgaDigitacionPackageDetails, HelgaDigitacionService } from './helga-digitacion.service';
import { normalizeUbCode } from './utils/normalize-ub-code.util';
export { normalizeUbCode } from './utils/normalize-ub-code.util';

export type ConsolidatedSyncMode = 'verify' | 'sync';

export interface ConsolidatedSyncOptions {
  mode: ConsolidatedSyncMode;
  useHelga: boolean;
  onRowProcessed?: (row: ConsolidatedCsvRow, meta: { processed: number; total: number }) => void;
  onProgress?: (meta: { processed: number; total: number; row: ConsolidatedCsvRow }) => void;
}

export interface ConsolidatedCsvRow {
  rowNumber: number;
  hawb: string;
  trackingId: string;
  rawNote: string;
  normalizedUbCode: string | null;
  description: string;
  weight: number | null;
  service: string;
  shipper: string;
  imageUrls: string[];
  validationIssues: string[];
  status:
    | 'existing'
    | 'provider_backfilled'
    | 'ready_to_sync'
    | 'missing_tracking'
    | 'missing_user'
    | 'invalid_weight'
    | 'helga_enriched'
    | 'helga_unresolved';
  userId?: string;
}

export interface ConsolidatedSyncSummary {
  totalRows: number;
  existing: number;
  providerBackfilled: number;
  readyToSync: number;
  missingTracking: number;
  missingUser: number;
  invalidWeight: number;
  helgaEnriched: number;
  helgaUnresolved: number;
  created: number;
  omitted: number;
}

export interface ConsolidatedSyncResult {
  summary: ConsolidatedSyncSummary;
  existingPackages: Array<{ trackingId: string; userId?: string | null; status?: string }>;
  createdPackages: string[];
  pendingRows: Array<{
    rowNumber: number;
    hawb: string;
    trackingId: string;
    rawNote: string;
    normalizedUbCode: string | null;
    status: ConsolidatedCsvRow['status'];
    validationIssues: string[];
  }>;
  helgaLookups: Array<{
    trackingId: string;
    found: boolean;
    enriched: boolean;
  }>;
  rows: ConsolidatedCsvRow[];
}

type ExistingPackageRecord = {
  trackingId: string;
  userId?: string | null;
  status?: string;
  providerId?: string | null;
};

type UserRecord = {
  id: string;
  code: string;
  active: boolean;
};

const MIN_WEIGHT = 0.1;
const REQUIRED_HEADER = 'HAWB';
const DEFAULT_HELGA_PROVIDER_ID = '49a06118-6607-4021-a876-d059181ab39c';

function parseWeight(raw: string): number | null {
  const normalized = String(raw || '').trim().replace(',', '.');
  if (!normalized) return null;

  const weight = Number(normalized);
  if (!Number.isFinite(weight) || weight <= 0) return null;

  return weight;
}

function findHeaderIndex(rows: string[][]): number {
  const index = rows.findIndex((row) => row.includes(REQUIRED_HEADER));
  if (index === -1) {
    throw new Error('Unable to locate consolidated CSV header row');
  }

  return index;
}

export function parseConsolidatedCsv(csvContent: string): ConsolidatedCsvRow[] {
  const lines = csvContent.split(/\r?\n/);
  const headerLine = lines.find((line) => line.includes(REQUIRED_HEADER));
  const delimiter = headerLine?.includes(';') ? ';' : ',';

  const rows = parse(csvContent, {
    delimiter,
    relax_column_count: true,
    relax_quotes: true,
    skip_empty_lines: false,
  }) as string[][];

  const headerIndex = findHeaderIndex(rows);
  const header = rows[headerIndex].map((value) => String(value || '').trim());
  const idx = Object.fromEntries(header.map((name, index) => [name, index]));

  return rows
    .slice(headerIndex + 1)
    .map((row, offset) => ({ row, rowNumber: headerIndex + offset + 2 }))
    .filter(({ row }) => row.some((cell) => String(cell || '').trim()))
    .map(({ row, rowNumber }) => {
      const hawb = String(row[idx.HAWB] || '').trim();
      const trackingId = String(row[idx.TRACKING] || '').trim();
      const rawNote = String(row[idx.NOTE] || '').trim();
      const description = String(row[idx.DESCRIPTION] || row[idx.SACA] || '').trim();
      const weight = parseWeight(
        String(row[idx.Kgs] || row[idx.WEIGHT] || row[idx.PESO] || '').trim(),
      );

      return {
        rowNumber,
        hawb,
        trackingId,
        rawNote,
        normalizedUbCode: normalizeUbCode(rawNote),
        description,
        weight,
        service: String(row[idx.SERVICE] || '').trim(),
        shipper: String(row[idx.SHIPPER] || '').trim(),
        imageUrls: [],
        validationIssues: [],
        status: 'ready_to_sync' as const,
      };
    })
    .filter((row) => row.hawb || row.rawNote || row.description || row.service || row.shipper)
    .filter((row) => {
      if (!row.hawb) return true;

      const normalizedHawb = row.hawb.toUpperCase();
      return /^(UBX|GSF|GF|CN|SPX|YW)[A-Z0-9-]+$/.test(normalizedHawb)
        || /^\d{10,}$/.test(normalizedHawb);
    });
}

@Injectable()
export class ConsolidatedPackageSyncService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settingsService: SettingsService,
    private readonly helgaDigitacionService: HelgaDigitacionService,
  ) {}

  async processCsvContent(
    csvContent: string,
    options: ConsolidatedSyncOptions,
  ): Promise<ConsolidatedSyncResult> {
    const rows = parseConsolidatedCsv(csvContent);
    const exchange = Number((await this.settingsService.getExchange()).value);
    const store = await this.prisma.store.findFirst();
    const defaultProvider =
      options.mode === 'sync'
        ? await this.prisma.provider.findUnique({
            where: { id: DEFAULT_HELGA_PROVIDER_ID },
            select: { id: true, name: true },
          })
        : null;

    if (!store) {
      throw new Error('No default store found');
    }

    if (options.mode === 'sync' && !defaultProvider) {
      throw new Error('No default package provider found');
    }

    const trackingIds = [...new Set(rows.map((row) => row.trackingId).filter(Boolean))];
    const normalizedCodes = [...new Set(rows.map((row) => row.normalizedUbCode).filter(Boolean))];

    const [existingPackages, users] = await Promise.all([
      trackingIds.length
        ? this.prisma.package.findMany({
            where: { trackingId: { in: trackingIds } },
            select: { trackingId: true, userId: true, status: true, providerId: true },
          })
        : [],
      normalizedCodes.length
        ? this.prisma.user.findMany({
            where: { code: { in: normalizedCodes } },
            select: { id: true, code: true, active: true },
          })
        : [],
    ]);

    const existingByTracking = new Map<string, ExistingPackageRecord>(
      (existingPackages as ExistingPackageRecord[]).map((pkg) => [pkg.trackingId, pkg]),
    );
    const usersByCode = new Map<string, UserRecord>(
      (users as UserRecord[]).map((user) => [user.code.toUpperCase(), user]),
    );
    const createdPackages: string[] = [];
    const helgaLookups: ConsolidatedSyncResult['helgaLookups'] = [];
    let processed = 0;

    for (const row of rows) {
      row.validationIssues = [];
      row.status = 'ready_to_sync';

      if (row.trackingId && existingByTracking.has(row.trackingId)) {
        const existingPackage = existingByTracking.get(row.trackingId)!;

        if (options.mode === 'sync') {
          const updateData: Record<string, unknown> = {};

          if (!existingPackage.providerId && defaultProvider) {
            updateData.provider = { connect: { id: defaultProvider.id } };
          }

          if (!existingPackage.userId && row.normalizedUbCode) {
            const matchedUser = usersByCode.get(row.normalizedUbCode);
            if (matchedUser?.active) {
              updateData.userId = matchedUser.id;
              existingPackage.userId = matchedUser.id;
            }
          }

          if (Object.keys(updateData).length > 0) {
            await this.prisma.package.update({
              where: { trackingId: row.trackingId },
              data: updateData,
            });
            if (updateData.provider && defaultProvider) {
              existingPackage.providerId = defaultProvider.id;
            }
            row.status = updateData.provider ? 'provider_backfilled' : 'existing';
          } else {
            row.status = 'existing';
          }
        } else {
          row.status = 'existing';
        }

        row.userId = existingPackage.userId || undefined;
        processed += 1;
        this.emitProgress(options, row, processed, rows.length);
        continue;
      }

      const user = row.normalizedUbCode ? usersByCode.get(row.normalizedUbCode) : null;
      if (user?.active) {
        row.userId = user.id;
      }

      if (!row.userId) {
        row.status = 'missing_user';
        row.validationIssues.push('user_missing');
      }

      if (row.weight === null) {
        row.status = row.status === 'missing_user' ? 'missing_user' : 'invalid_weight';
        row.validationIssues.push('weight_missing');
      }

      if (!row.description) {
        row.validationIssues.push('description_missing');
      }

      let helgaEnriched = false;

      if (options.useHelga && this.shouldLookupHelga(row)) {
        const details = await this.helgaDigitacionService.findPackageDetailsByTracking(
          row.trackingId || row.hawb,
        );
        if (details?.normalizedUbCode && !usersByCode.has(details.normalizedUbCode)) {
          const helgaUsers = await this.prisma.user.findMany({
            where: { code: { in: [details.normalizedUbCode] } },
            select: { id: true, code: true, active: true },
          });

          for (const user of helgaUsers as UserRecord[]) {
            usersByCode.set(user.code.toUpperCase(), user);
          }
        }
        helgaEnriched = this.applyHelgaDetails(row, details, usersByCode);
        helgaLookups.push({
          trackingId: row.trackingId || row.hawb,
          found: Boolean(details),
          enriched: helgaEnriched,
        });
      }

      if (row.trackingId && existingByTracking.has(row.trackingId)) {
        const existingPackage = existingByTracking.get(row.trackingId)!;

        if (options.mode === 'sync') {
          const postHelgaUpdateData: Record<string, unknown> = {};

          if (!existingPackage.providerId && defaultProvider) {
            postHelgaUpdateData.provider = { connect: { id: defaultProvider.id } };
          }

          if (!existingPackage.userId && row.normalizedUbCode) {
            const matchedUser = usersByCode.get(row.normalizedUbCode);
            if (matchedUser?.active) {
              postHelgaUpdateData.userId = matchedUser.id;
              existingPackage.userId = matchedUser.id;
            }
          }

          if (Object.keys(postHelgaUpdateData).length > 0) {
            await this.prisma.package.update({
              where: { trackingId: row.trackingId },
              data: postHelgaUpdateData,
            });
            if (postHelgaUpdateData.provider && defaultProvider) {
              existingPackage.providerId = defaultProvider.id;
            }
            row.status = postHelgaUpdateData.provider ? 'provider_backfilled' : 'existing';
          } else {
            row.status = 'existing';
          }
        } else {
          row.status = 'existing';
        }

        row.userId = existingPackage.userId || undefined;
        processed += 1;
        this.emitProgress(options, row, processed, rows.length);
        continue;
      }

      if (!row.trackingId) {
        row.status = options.useHelga ? 'helga_unresolved' : 'missing_tracking';
        if (!row.validationIssues.includes('tracking_missing')) {
          row.validationIssues.push('tracking_missing');
        }
        processed += 1;
        this.emitProgress(options, row, processed, rows.length);
        continue;
      }

      if (!row.userId) {
        row.status = options.useHelga ? 'helga_unresolved' : 'missing_user';
        if (!row.validationIssues.includes('user_missing')) {
          row.validationIssues.push('user_missing');
        }
        processed += 1;
        this.emitProgress(options, row, processed, rows.length);
        continue;
      }

      if (row.weight === null) {
        row.status = options.useHelga ? 'helga_unresolved' : 'invalid_weight';
        if (!row.validationIssues.includes('weight_missing')) {
          row.validationIssues.push('weight_missing');
        }
        processed += 1;
        this.emitProgress(options, row, processed, rows.length);
        continue;
      }

      if (!row.description) {
        row.status = options.useHelga ? 'helga_unresolved' : 'invalid_weight';
        if (!row.validationIssues.includes('description_missing')) {
          row.validationIssues.push('description_missing');
        }
        processed += 1;
        this.emitProgress(options, row, processed, rows.length);
        continue;
      }

      row.status = helgaEnriched ? 'helga_enriched' : 'ready_to_sync';

      if (options.mode !== 'sync') {
        processed += 1;
        this.emitProgress(options, row, processed, rows.length);
        continue;
      }

      try {
        await this.prisma.package.create({
          data: {
            trackingId: row.trackingId,
            description: row.description,
            weight: row.weight,
            status: PackageStates.IN_PROVIDER,
            exchange,
            lastStatusChange: new Date(),
            store: { connect: { id: store.id } },
            provider: { connect: { id: defaultProvider!.id } },
            user: { connect: { id: row.userId } },
          } satisfies Prisma.PackageCreateInput,
        });
        createdPackages.push(row.trackingId);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          row.status = 'existing';
          processed += 1;
          this.emitProgress(options, row, processed, rows.length);
          continue;
        }

        throw error;
      }

      processed += 1;
      this.emitProgress(options, row, processed, rows.length);
      continue;
    }

    const summary = this.buildSummary(rows, createdPackages.length);

    return {
      summary,
      existingPackages,
      createdPackages,
      pendingRows: rows
        .filter((row) =>
          row.status !== 'existing' &&
          row.status !== 'provider_backfilled' &&
          row.status !== 'ready_to_sync' &&
          row.status !== 'helga_enriched')
        .map((row) => ({
          rowNumber: row.rowNumber,
          hawb: row.hawb,
          trackingId: row.trackingId,
          rawNote: row.rawNote,
          normalizedUbCode: row.normalizedUbCode,
          status: row.status,
          validationIssues: row.validationIssues,
        })),
      helgaLookups,
      rows,
    };
  }

  private shouldLookupHelga(row: ConsolidatedCsvRow) {
    if (!row.trackingId && !row.hawb) return false;
    if (!this.helgaDigitacionService.hasCredentials()) return false;

    return !row.trackingId || !row.userId || row.weight === null || !row.description;
  }

  private emitProgress(
    options: ConsolidatedSyncOptions,
    row: ConsolidatedCsvRow,
    processed: number,
    total: number,
  ) {
    options.onRowProcessed?.(row, { processed, total });
    options.onProgress?.({ processed, total, row });
  }

  private applyHelgaDetails(
    row: ConsolidatedCsvRow,
    details: HelgaDigitacionPackageDetails | null,
    usersByCode: Map<string, UserRecord>,
  ) {
    if (!details) return false;

    let enriched = false;

    if (!row.trackingId && details.trackingId) {
      row.trackingId = details.trackingId;
      enriched = true;
    }

    if (!row.normalizedUbCode && details.normalizedUbCode) {
      row.normalizedUbCode = details.normalizedUbCode;
      row.rawNote = row.rawNote || details.rawClientCode || '';
      enriched = true;
    }

    if (!row.userId && details.normalizedUbCode) {
      const user = usersByCode.get(details.normalizedUbCode);
      if (user?.active) {
        row.userId = user.id;
        enriched = true;
      }
    }

    if (!row.description && details.description) {
      row.description = details.description;
      enriched = true;
    }

    if (!row.imageUrls.length && details.imageUrls.length) {
      row.imageUrls = [...details.imageUrls];
      enriched = true;
    }

    if (row.weight === null && typeof details.weight === 'number') {
      row.weight = details.weight;
      enriched = true;
    }

    if (enriched) {
      row.status = 'helga_enriched';
      row.validationIssues = row.validationIssues.filter(
        (issue) =>
          issue !== 'user_missing' &&
          issue !== 'weight_missing' &&
          issue !== 'description_missing',
      );
    }

    return enriched;
  }

  private buildSummary(rows: ConsolidatedCsvRow[], created: number): ConsolidatedSyncSummary {
    return rows.reduce<ConsolidatedSyncSummary>(
      (acc, row) => {
        acc.totalRows += 1;

        if (row.status === 'existing') acc.existing += 1;
        if (row.status === 'provider_backfilled') acc.providerBackfilled += 1;
        if (row.status === 'ready_to_sync') acc.readyToSync += 1;
        if (row.status === 'missing_tracking') acc.missingTracking += 1;
        if (row.status === 'missing_user') acc.missingUser += 1;
        if (row.status === 'invalid_weight') acc.invalidWeight += 1;
        if (row.status === 'helga_enriched') acc.helgaEnriched += 1;
        if (row.status === 'helga_unresolved') acc.helgaUnresolved += 1;
        if (
          row.status !== 'existing' &&
          row.status !== 'provider_backfilled' &&
          row.status !== 'ready_to_sync' &&
          row.status !== 'helga_enriched'
        ) {
          acc.omitted += 1;
        }

        return acc;
      },
      {
        totalRows: 0,
        existing: 0,
        providerBackfilled: 0,
        readyToSync: 0,
        missingTracking: 0,
        missingUser: 0,
        invalidWeight: 0,
        helgaEnriched: 0,
        helgaUnresolved: 0,
        created,
        omitted: 0,
      },
    );
  }
}

export function normalizeHelgaWeight(value: number | null | undefined) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return MIN_WEIGHT;
  }

  return value;
}
