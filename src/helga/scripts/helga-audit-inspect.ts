import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import {
  HelgaWebhookAuditNotificationStatus,
  HelgaWebhookAuditProcessingStatus,
  HelgaWebhookAuditRelationshipStatus,
  HelgaWebhookAuditUbCodeSource,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '@db/prisma/prisma.service';

export interface HelgaAuditInspectArgs {
  days: number;
  tracking?: string;
  relationshipStatus?: HelgaWebhookAuditRelationshipStatus;
  processingStatus?: HelgaWebhookAuditProcessingStatus;
  limit: number;
}

export interface HelgaAuditInspectRow {
  createdAt: Date;
  tracking: string | null;
  rawClientCode: string | null;
  normalizedUbCode: string | null;
  normalizedUbCodeSource: HelgaWebhookAuditUbCodeSource | string | null;
  relationshipStatus: HelgaWebhookAuditRelationshipStatus | string | null;
  notificationStatus: HelgaWebhookAuditNotificationStatus | string | null;
  packageId: string | null;
  resolvedUserId: string | null;
  errorMessage: string | null;
}

function getArg(args: string[], name: string) {
  const inline = args.find((arg) => arg.startsWith(`--${name}=`));
  if (inline) return inline.split('=').slice(1).join('=');

  const index = args.findIndex((arg) => arg === `--${name}`);
  if (index === -1) return undefined;

  return args[index + 1];
}

function parsePositiveNumber(value: string | undefined, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseRelationshipStatus(value: string | undefined) {
  if (!value) return undefined;

  switch (value) {
    case HelgaWebhookAuditRelationshipStatus.LINKED:
      return HelgaWebhookAuditRelationshipStatus.LINKED;
    case HelgaWebhookAuditRelationshipStatus.LINKED_INACTIVE_USER:
      return HelgaWebhookAuditRelationshipStatus.LINKED_INACTIVE_USER;
    case HelgaWebhookAuditRelationshipStatus.NOT_LINKED_CODE_NOT_RESOLVED:
      return HelgaWebhookAuditRelationshipStatus.NOT_LINKED_CODE_NOT_RESOLVED;
    case HelgaWebhookAuditRelationshipStatus.NOT_LINKED_USER_NOT_FOUND:
      return HelgaWebhookAuditRelationshipStatus.NOT_LINKED_USER_NOT_FOUND;
    case HelgaWebhookAuditRelationshipStatus.ERROR:
      return HelgaWebhookAuditRelationshipStatus.ERROR;
    default:
      throw new Error(`Unsupported --relationship value: ${value}`);
  }
}

function parseProcessingStatus(value: string | undefined) {
  if (!value) return undefined;

  switch (value) {
    case HelgaWebhookAuditProcessingStatus.RECEIVED:
      return HelgaWebhookAuditProcessingStatus.RECEIVED;
    case HelgaWebhookAuditProcessingStatus.PROCESSED:
      return HelgaWebhookAuditProcessingStatus.PROCESSED;
    case HelgaWebhookAuditProcessingStatus.FAILED:
      return HelgaWebhookAuditProcessingStatus.FAILED;
    default:
      throw new Error(`Unsupported --processing value: ${value}`);
  }
}

export function parseAuditInspectArgs(
  args = process.argv.slice(2),
): HelgaAuditInspectArgs {
  return {
    days: parsePositiveNumber(getArg(args, 'days'), 90),
    tracking: getArg(args, 'tracking'),
    relationshipStatus: parseRelationshipStatus(getArg(args, 'relationship')),
    processingStatus: parseProcessingStatus(getArg(args, 'processing')),
    limit: parsePositiveNumber(getArg(args, 'limit'), 50),
  };
}

export function buildAuditInspectWhere(
  args: HelgaAuditInspectArgs,
  now = new Date(),
): Prisma.HelgaWebhookAuditWhereInput {
  const since = new Date(now);
  since.setDate(since.getDate() - args.days);

  return {
    createdAt: {
      gte: since,
    },
    ...(args.tracking && { tracking: args.tracking }),
    ...(args.relationshipStatus && {
      relationshipStatus: args.relationshipStatus,
    }),
    ...(args.processingStatus && { processingStatus: args.processingStatus }),
  };
}

function escapeCsv(value: Date | string | number | null | undefined) {
  const text = value instanceof Date ? value.toISOString() : String(value ?? '');
  if (!text.includes(',') && !text.includes('"') && !text.includes('\n')) {
    return text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

export function renderAuditRows(rows: HelgaAuditInspectRow[]) {
  const header = [
    'createdAt',
    'tracking',
    'rawClientCode',
    'normalizedUbCode',
    'normalizedUbCodeSource',
    'relationshipStatus',
    'notificationStatus',
    'packageId',
    'resolvedUserId',
    'errorMessage',
  ];
  const lines = rows.map((row) =>
    [
      row.createdAt,
      row.tracking,
      row.rawClientCode,
      row.normalizedUbCode,
      row.normalizedUbCodeSource,
      row.relationshipStatus,
      row.notificationStatus,
      row.packageId,
      row.resolvedUserId,
      row.errorMessage,
    ]
      .map(escapeCsv)
      .join(','),
  );

  return [header.join(','), ...lines].join('\n');
}

async function bootstrap() {
  const args = parseAuditInspectArgs();
  const { ConsolidatedPackageSyncCliModule } = await import(
    './consolidated-package-sync.module'
  );

  const app = await NestFactory.createApplicationContext(
    ConsolidatedPackageSyncCliModule,
    { logger: false },
  );

  try {
    const prisma = app.get(PrismaService);
    const rows = await prisma.helgaWebhookAudit.findMany({
      where: buildAuditInspectWhere(args),
      orderBy: { createdAt: 'desc' },
      take: args.limit,
      select: {
        createdAt: true,
        tracking: true,
        rawClientCode: true,
        normalizedUbCode: true,
        normalizedUbCodeSource: true,
        relationshipStatus: true,
        notificationStatus: true,
        packageId: true,
        resolvedUserId: true,
        errorMessage: true,
      },
    });

    console.log(renderAuditRows(rows));
  } catch (error) {
    console.error('[HelgaAuditInspect] Fatal error:', error);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  bootstrap();
}
