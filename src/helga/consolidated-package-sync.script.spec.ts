import {
  buildCsvReportPath,
  buildStreamingCsvReportPath,
  parseCliArgs,
  renderCsvReport,
  renderCsvRow,
  resolveCsvReportPath,
  shouldFailOnCsvReportError,
} from './scripts/consolidated-package-sync';

describe('consolidated-package-sync CLI', () => {
  it('parses required and optional flags', () => {
    expect(
      parseCliArgs([
        '--mode=sync',
        '--csv=/tmp/input.csv',
        '--use-helga',
        '--report=/tmp/report.json',
      ]),
    ).toEqual({
      mode: 'sync',
      csvPath: '/tmp/input.csv',
      useHelga: true,
      reportPath: '/tmp/report.json',
    });
  });

  it('rejects unsupported mode values', () => {
    expect(() => parseCliArgs(['--mode=nope'])).toThrow(
      '--mode must be one of: verify, sync',
    );
  });

  it('builds a default csv report path for verify mode', () => {
    expect(
      buildStreamingCsvReportPath({
        mode: 'verify',
        csvPath: '/tmp/input.csv',
        useHelga: false,
      }),
    ).toBe('/tmp/input.verify-report.csv');
  });

  it('builds a default csv report path for sync mode', () => {
    expect(
      buildStreamingCsvReportPath({
        mode: 'sync',
        csvPath: '/tmp/input.csv',
        useHelga: false,
      }),
    ).toBe('/tmp/input.sync-report.csv');
  });

  it('uses the provided report path when it is already a csv file', () => {
    expect(
      buildStreamingCsvReportPath({
        mode: 'verify',
        csvPath: '/tmp/input.csv',
        useHelga: false,
        reportPath: '/tmp/custom-report.csv',
      }),
    ).toBe('/tmp/custom-report.csv');
  });

  it('rejects using the input csv path as the verify report path', () => {
    expect(() =>
      resolveCsvReportPath({
        mode: 'verify',
        csvPath: '/tmp/input.csv',
        useHelga: false,
        reportPath: '/tmp/input.csv',
      }),
    ).toThrow('--report cannot point to the same file as --csv');
  });

  it('allows fallback to stdout-only when the csv report path was not explicitly requested', () => {
    expect(shouldFailOnCsvReportError(false)).toBe(false);
  });

  it('requires explicit report paths to be writable', () => {
    expect(shouldFailOnCsvReportError(true)).toBe(true);
  });

  it('renders verify rows as csv output', () => {
    const csv = renderCsvReport({
      summary: {
        totalRows: 1,
        existing: 0,
        providerBackfilled: 0,
        readyToSync: 1,
        missingTracking: 0,
        missingUser: 0,
        invalidWeight: 0,
        helgaEnriched: 0,
        helgaUnresolved: 0,
        created: 0,
        omitted: 0,
      },
      existingPackages: [],
      createdPackages: [],
      pendingRows: [],
      helgaLookups: [],
      rows: [
        {
          rowNumber: 9,
          hawb: 'UBX1',
          trackingId: 'UBX1',
          rawNote: 'UB123',
          normalizedUbCode: 'UB123',
          description: 'TEST',
          weight: 1.5,
          service: 'TARIFA REGULAR',
          shipper: 'POR DEFINIR',
          imageUrls: ['https://ifsplus.helgasys.com/descargar/1?signature=abc'],
          validationIssues: [],
          status: 'ready_to_sync',
          userId: 'user-1',
        },
      ],
    });

    expect(csv).toContain(
      'rowNumber,hawb,trackingId,rawNote,normalizedUbCode,status,validationIssues,description,weight,service,shipper,imageUrls,userId',
    );
    expect(csv).toContain(
      '9,UBX1,UBX1,UB123,UB123,ready_to_sync,,TEST,1.5,TARIFA REGULAR,POR DEFINIR,https://ifsplus.helgasys.com/descargar/1?signature=abc,user-1',
    );
  });

  it('renders processed rows for streaming sync reports', () => {
    const row = renderCsvRow({
      rowNumber: 9,
      hawb: 'UBX1',
      trackingId: 'GFS1',
      rawNote: 'UB123',
      normalizedUbCode: 'UB123',
      description: 'TEST',
      weight: 1.5,
      service: 'TARIFA REGULAR',
      shipper: 'POR DEFINIR',
      imageUrls: [],
      validationIssues: ['user_missing'],
      status: 'missing_user',
      userId: undefined,
    });

    expect(row).toBe('9,UBX1,GFS1,UB123,UB123,missing_user,user_missing,TEST,1.5,TARIFA REGULAR,POR DEFINIR,,');
  });
});
