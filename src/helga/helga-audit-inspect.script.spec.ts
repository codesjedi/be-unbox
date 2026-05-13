import {
  buildAuditInspectWhere,
  parseAuditInspectArgs,
  renderAuditRows,
} from './scripts/helga-audit-inspect';

describe('helga-audit-inspect CLI helpers', () => {
  it('parses filters for days, tracking, relationship status and limit', () => {
    expect(
      parseAuditInspectArgs([
        '--days=7',
        '--tracking=GF123',
        '--relationship=NOT_LINKED_USER_NOT_FOUND',
        '--limit=20',
      ]),
    ).toEqual({
      days: 7,
      tracking: 'GF123',
      relationshipStatus: 'NOT_LINKED_USER_NOT_FOUND',
      processingStatus: undefined,
      limit: 20,
    });
  });

  it('builds a Prisma where filter using the selected date window', () => {
    expect(
      buildAuditInspectWhere(
        {
          days: 7,
          tracking: 'GF123',
          relationshipStatus: 'NOT_LINKED_USER_NOT_FOUND',
          processingStatus: undefined,
          limit: 20,
        },
        new Date('2026-05-10T12:00:00.000Z'),
      ),
    ).toEqual({
      createdAt: {
        gte: new Date('2026-05-03T12:00:00.000Z'),
      },
      tracking: 'GF123',
      relationshipStatus: 'NOT_LINKED_USER_NOT_FOUND',
    });
  });

  it('renders concise rows for unresolved webhook audits', () => {
    const output = renderAuditRows([
      {
        createdAt: new Date('2026-05-10T12:00:00.000Z'),
        tracking: 'GF123',
        rawClientCode: 'SIN CODIGO',
        normalizedUbCode: null,
        normalizedUbCodeSource: null,
        relationshipStatus: 'NOT_LINKED_CODE_NOT_RESOLVED',
        notificationStatus: 'SKIPPED_USER_NOT_LINKED',
        packageId: 'pkg-1',
        resolvedUserId: null,
        errorMessage: null,
      },
    ]);

    expect(output).toContain(
      'tracking,rawClientCode,normalizedUbCode,normalizedUbCodeSource',
    );
    expect(output).toContain(
      '2026-05-10T12:00:00.000Z,GF123,SIN CODIGO,,,NOT_LINKED_CODE_NOT_RESOLVED,SKIPPED_USER_NOT_LINKED,pkg-1,,',
    );
  });
});
