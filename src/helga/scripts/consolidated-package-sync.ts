import 'reflect-metadata';
import * as fs from 'fs';
import * as path from 'path';
import { NestFactory } from '@nestjs/core';
import {
  ConsolidatedPackageSyncService,
  ConsolidatedSyncMode,
} from '../consolidated-package-sync.service';

export interface ConsolidatedPackageSyncCliArgs {
  mode: ConsolidatedSyncMode;
  csvPath: string;
  useHelga: boolean;
  reportPath?: string;
}

function escapeCsv(value: string | number | null | undefined) {
  const text = String(value ?? '');
  if (!text.includes(',') && !text.includes('"') && !text.includes('\n')) {
    return text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function getArg(args: string[], name: string) {
  const inline = args.find((arg) => arg.startsWith(`--${name}=`));
  if (inline) return inline.split('=').slice(1).join('=');

  const index = args.findIndex((arg) => arg === `--${name}`);
  if (index === -1) return undefined;

  return args[index + 1];
}

export function parseCliArgs(args = process.argv.slice(2)): ConsolidatedPackageSyncCliArgs {
  const mode = getArg(args, 'mode') as ConsolidatedSyncMode | undefined;
  if (mode !== 'verify' && mode !== 'sync') {
    throw new Error('--mode must be one of: verify, sync');
  }

  const csvPath =
    getArg(args, 'csv') ||
    path.resolve(process.cwd(), '..', '260313_CONSOLIDADO_UNBOX_03.13.csv');
  const reportPath = getArg(args, 'report');
  const useHelga = args.includes('--use-helga');

  return {
    mode,
    csvPath,
    useHelga,
    reportPath,
  };
}

export function buildStreamingCsvReportPath(args: ConsolidatedPackageSyncCliArgs) {
  if (args.reportPath?.toLowerCase().endsWith('.csv')) {
    return args.reportPath;
  }

  const parsed = path.parse(args.csvPath);
  return path.join(parsed.dir, `${parsed.name}.${args.mode}-report.csv`);
}

export function buildCsvReportPath(args: ConsolidatedPackageSyncCliArgs) {
  return buildStreamingCsvReportPath(args);
}

export function resolveCsvReportPath(args: ConsolidatedPackageSyncCliArgs) {
  const reportPath = buildStreamingCsvReportPath(args);
  if (path.resolve(reportPath) === path.resolve(args.csvPath)) {
    throw new Error('--report cannot point to the same file as --csv');
  }

  return reportPath;
}

export function shouldFailOnCsvReportError(explicitReportPath: boolean) {
  return explicitReportPath;
}

function buildJsonSidecarPath(reportPath: string) {
  if (reportPath.toLowerCase().endsWith('.json')) return reportPath;

  const parsed = path.parse(reportPath);
  return path.join(parsed.dir, `${parsed.name}.json`);
}

function renderReport(result: Awaited<ReturnType<ConsolidatedPackageSyncService['processCsvContent']>>) {
  return JSON.stringify(result, null, 2);
}

export function renderCsvReport(
  result: Awaited<ReturnType<ConsolidatedPackageSyncService['processCsvContent']>>,
) {
  const header = getCsvHeader();

  const lines = result.rows.map((row) => renderCsvRow(row));

  return [header.join(','), ...lines].join('\n');
}

function getCsvHeader() {
  return [
    'rowNumber',
    'hawb',
    'trackingId',
    'rawNote',
    'normalizedUbCode',
    'status',
    'validationIssues',
    'description',
    'weight',
    'service',
    'shipper',
    'imageUrls',
    'userId',
  ];
}

export function renderCsvRow(
  row: Awaited<ReturnType<ConsolidatedPackageSyncService['processCsvContent']>>['rows'][number],
) {
  return [
    row.rowNumber,
    row.hawb,
    row.trackingId,
    row.rawNote,
    row.normalizedUbCode,
    row.status,
    row.validationIssues.join('|'),
    row.description,
    row.weight,
    row.service,
    row.shipper,
    row.imageUrls.join('|'),
    row.userId,
  ]
    .map(escapeCsv)
    .join(',');
}

async function bootstrap() {
  const args = parseCliArgs();
  const csvContent = fs.readFileSync(args.csvPath, 'utf-8');
  const { ConsolidatedPackageSyncCliModule } = await import(
    './consolidated-package-sync.module'
  );

  const app = await NestFactory.createApplicationContext(
    ConsolidatedPackageSyncCliModule,
    {
    logger: ['log', 'warn', 'error'],
    },
  );

  try {
    const service = app.get(ConsolidatedPackageSyncService);
    let csvReportPath: string | undefined;
    const explicitCsvReportPath = Boolean(args.reportPath?.toLowerCase().endsWith('.csv'));

    if (args.mode === 'verify' || args.mode === 'sync') {
      try {
        csvReportPath = resolveCsvReportPath(args);
        fs.writeFileSync(csvReportPath, `${getCsvHeader().join(',')}\n`, 'utf-8');
        console.log(
          `[ConsolidatedSync] Streaming CSV ${args.mode} report to ${csvReportPath}`,
        );
      } catch (error) {
        if (shouldFailOnCsvReportError(explicitCsvReportPath)) {
          throw error;
        }

        console.warn(
          `[ConsolidatedSync] Unable to stream CSV ${args.mode} report: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    const result = await service.processCsvContent(csvContent, {
      mode: args.mode,
      useHelga: args.useHelga,
      onRowProcessed: (row, meta) => {
        if (csvReportPath) {
          fs.appendFileSync(csvReportPath, `${renderCsvRow(row)}\n`, 'utf-8');
        }
        console.log(
          `[ConsolidatedSync] ${meta.processed}/${meta.total} ${row.hawb || row.trackingId} -> ${row.status}`,
        );
      },
    });
    const report = renderReport(result);
    const shouldWriteCsvAfterProcess = !csvReportPath;
    const csvReport = shouldWriteCsvAfterProcess ? renderCsvReport(result) : null;

    if (args.reportPath) {
      if (!args.reportPath.toLowerCase().endsWith('.csv')) {
        fs.writeFileSync(buildJsonSidecarPath(args.reportPath), report);
        console.log(
          `[ConsolidatedSync] Report written to ${buildJsonSidecarPath(args.reportPath)}`,
        );
      }
    } else {
      console.log(report);
    }

    if (csvReportPath) {
      console.log(`[ConsolidatedSync] CSV ${args.mode} report written to ${csvReportPath}`);
    } else {
      try {
        const fallbackCsvReportPath = resolveCsvReportPath(args);
        if (!args.reportPath || fallbackCsvReportPath !== args.reportPath) {
          fs.writeFileSync(fallbackCsvReportPath, csvReport || renderCsvReport(result));
          console.log(
            `[ConsolidatedSync] CSV ${args.mode} report written to ${fallbackCsvReportPath}`,
          );
        }
      } catch (error) {
        if (shouldFailOnCsvReportError(explicitCsvReportPath)) {
          throw error;
        }

        console.warn(
          `[ConsolidatedSync] Skipping final CSV ${args.mode} report write: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    process.exitCode =
      args.mode === 'sync' && result.summary.omitted > 0 ? 1 : 0;
  } catch (error) {
    console.error('[ConsolidatedSync] Fatal error:', error);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  bootstrap();
}
