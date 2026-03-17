import { PackageStates } from '@prisma/client';

import {
  ConsolidatedPackageSyncService,
  parseConsolidatedCsv,
  normalizeUbCode,
} from './consolidated-package-sync.service';

describe('ConsolidatedPackageSyncService', () => {
  const buildRow = (values: Partial<Record<string, string>>) => {
    const columns = [
      'TRACKING',
      'HAWB',
      'REFERENCIA',
      'SACA',
      'PRECINTO SACA',
      'SERVICE',
      'SHIPPER',
      'ID TYPE SHIPPER',
      'ID NUMBER SHIPPER',
      'COUNTRY',
      'STATE',
      'CITY',
      'ZONE',
      'ADDRESS',
      'POSTAL CODE',
      'WEIGHT',
      'NOTE',
    ];

    return columns.map((column) => values[column] || '').join(';');
  };

  const prisma = {
    package: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    provider: {
      findUnique: jest.fn(),
    },
    user: {
      findMany: jest.fn(),
    },
    store: {
      findFirst: jest.fn(),
    },
  };

  const settingsService = {
    getExchange: jest.fn(),
  };

  const helgaDigitacionService = {
    hasCredentials: jest.fn(),
    findPackageDetailsByTracking: jest.fn(),
  };

  let service: ConsolidatedPackageSyncService;

  beforeEach(() => {
    jest.resetAllMocks();

    prisma.package.findMany.mockResolvedValue([]);
    prisma.package.create.mockResolvedValue({ id: 'created-pkg' });
    prisma.package.update.mockResolvedValue({ id: 'updated-pkg' });
    prisma.provider.findUnique.mockResolvedValue({
      id: 'provider-1',
      name: 'Miami Aereo',
    });
    prisma.user.findMany.mockResolvedValue([
      { id: 'user-1', code: 'UB72487', active: true },
      { id: 'user-2', code: 'UB16206', active: true },
    ]);
    prisma.store.findFirst.mockResolvedValue({ id: 'store-1', name: 'Deposito Central' });
    settingsService.getExchange.mockResolvedValue({ value: '7850' });
    helgaDigitacionService.hasCredentials.mockReturnValue(true);
    helgaDigitacionService.findPackageDetailsByTracking.mockResolvedValue(null);

    service = new ConsolidatedPackageSyncService(
      prisma as any,
      settingsService as any,
      helgaDigitacionService as any,
    );
  });

  it('parses the consolidated manifest header and ignores empty rows', () => {
    const csv = [
      'EXPORTAR MANIFIESTO;2026-03-13 16:50:41;CONSOLIDADO',
      'EMPRESA;IFS PLUS;UNBOX 03.13.2026',
      'CIUDAD;Miami',
      'HAWB;REFERENCIA;SACA;PRECINTO SACA;SERVICE;SHIPPER;ID TYPE SHIPPER;ID NUMBER SHIPPER;COUNTRY;STATE;CITY;ZONE;ADDRESS;POSTAL CODE;NOTE',
      '',
      'UBX48308343;;BAG 1;;TARIFA REGULAR;POR DEFINIR;;;;;;;;;UB69328',
      ';;;;;;;;;;;;;;',
      'UBX48308332;;BAG 1;;TARIFA REGULAR;POR DEFINIR;;;;;;;;;UB58372',
    ].join('\n');

    const rows = parseConsolidatedCsv(csv);

    expect(rows).toEqual([
      expect.objectContaining({
        rowNumber: 6,
        hawb: 'UBX48308343',
        trackingId: '',
        rawNote: 'UB69328',
        service: 'TARIFA REGULAR',
        shipper: 'POR DEFINIR',
        imageUrls: [],
      }),
      expect.objectContaining({
        rowNumber: 8,
        hawb: 'UBX48308332',
        trackingId: '',
        rawNote: 'UB58372',
        imageUrls: [],
      }),
    ]);
  });

  it('normalizes UB note values using the project convention', () => {
    expect(normalizeUbCode('UB72487 -')).toBe('UB72487');
    expect(normalizeUbCode('UB 16206')).toBe('UB16206');
    expect(normalizeUbCode('LARISSA LOPEZ UB')).toBeNull();
    expect(normalizeUbCode('U59622')).toBeNull();
  });

  it('classifies rows during verify without mutating the database', async () => {
    prisma.package.findMany.mockResolvedValue([{ trackingId: 'GFS-EXISTING' }]);
    prisma.user.findMany.mockResolvedValue([
      { id: 'user-1', code: 'UB72487', active: true },
    ]);

    const csv = [
      'EXPORTAR MANIFIESTO;2026-03-13 16:50:41;CONSOLIDADO',
      'EMPRESA;IFS PLUS;UNBOX 03.13.2026',
      'TRACKING;HAWB;REFERENCIA;SACA;PRECINTO SACA;SERVICE;SHIPPER;ID TYPE SHIPPER;ID NUMBER SHIPPER;COUNTRY;STATE;CITY;ZONE;ADDRESS;POSTAL CODE;WEIGHT;NOTE',
      buildRow({ TRACKING: 'GFS-EXISTING', HAWB: 'UBX-EXISTING', SACA: 'BAG 1', SERVICE: 'TARIFA REGULAR', SHIPPER: 'POR DEFINIR', WEIGHT: '1.5', NOTE: 'UB72487' }),
      buildRow({ TRACKING: 'GFS-READY', HAWB: 'UBX-READY', SACA: 'BAG 1', SERVICE: 'TARIFA REGULAR', SHIPPER: 'POR DEFINIR', WEIGHT: '1.1', NOTE: 'UB72487' }),
      buildRow({ HAWB: 'UBX-NO-TRACK', SACA: 'BAG 1', SERVICE: 'TARIFA REGULAR', SHIPPER: 'POR DEFINIR', WEIGHT: '1.2', NOTE: 'UB72487' }),
      buildRow({ TRACKING: 'GFS-NO-USER', HAWB: 'UBX-NO-USER', SACA: 'BAG 1', SERVICE: 'TARIFA REGULAR', SHIPPER: 'POR DEFINIR', WEIGHT: '2.2', NOTE: 'SIN CODIGO' }),
    ].join('\n');

    const result = await service.processCsvContent(csv, {
      mode: 'verify',
      useHelga: false,
    });

    expect(result.summary).toEqual(
      expect.objectContaining({
        totalRows: 4,
        existing: 1,
        readyToSync: 1,
        missingTracking: 1,
        missingUser: 1,
        invalidWeight: 0,
        created: 0,
      }),
    );
    expect(prisma.package.create).not.toHaveBeenCalled();
    expect(prisma.package.update).not.toHaveBeenCalled();
  });

  it('creates only complete missing packages in sync mode', async () => {
    prisma.package.findMany.mockResolvedValue([]);
    prisma.user.findMany.mockResolvedValue([
      { id: 'user-1', code: 'UB72487', active: true },
    ]);

    const csv = [
      'EXPORTAR MANIFIESTO;2026-03-13 16:50:41;CONSOLIDADO',
      'EMPRESA;IFS PLUS;UNBOX 03.13.2026',
      'TRACKING;HAWB;REFERENCIA;SACA;PRECINTO SACA;SERVICE;SHIPPER;ID TYPE SHIPPER;ID NUMBER SHIPPER;COUNTRY;STATE;CITY;ZONE;ADDRESS;POSTAL CODE;WEIGHT;NOTE',
      buildRow({ TRACKING: 'GFS-READY', HAWB: 'UBX-READY', SACA: 'BAG 1', SERVICE: 'TARIFA REGULAR', SHIPPER: 'POR DEFINIR', WEIGHT: '1.8', NOTE: 'UB72487' }),
      buildRow({ TRACKING: 'GFS-NO-USER', HAWB: 'UBX-NO-USER', SACA: 'BAG 1', SERVICE: 'TARIFA REGULAR', SHIPPER: 'POR DEFINIR', WEIGHT: '2.4', NOTE: 'SIN CODIGO' }),
    ].join('\n');

    const result = await service.processCsvContent(csv, {
      mode: 'sync',
      useHelga: false,
    });

    expect(prisma.package.create).toHaveBeenCalledTimes(1);
    expect(prisma.package.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        trackingId: 'GFS-READY',
        description: 'BAG 1',
        weight: 1.8,
        status: PackageStates.IN_PROVIDER,
        exchange: 7850,
        provider: { connect: { id: 'provider-1' } },
        user: { connect: { id: 'user-1' } },
        store: { connect: { id: 'store-1' } },
      }),
    });
    expect(result.summary).toEqual(
      expect.objectContaining({
        created: 1,
        missingUser: 1,
      }),
    );
  });

  it('uses helga fallback only when enabled and reclassifies enriched rows', async () => {
    prisma.package.findMany.mockResolvedValue([]);
    prisma.user.findMany.mockResolvedValue([
      { id: 'user-1', code: 'UB72487', active: true },
    ]);
    helgaDigitacionService.findPackageDetailsByTracking.mockResolvedValue({
      trackingId: 'GFS-HELGA',
      hawb: 'UBX-HELGA',
      rawClientCode: 'UB72487 -',
      normalizedUbCode: 'UB72487',
      description: 'Zapatos',
      weight: 1.7,
      imageUrls: [
        'https://ifsplus.helgasys.com/descargar/347088?signature=abc',
        'https://ifsplus.helgasys.com/descargar/346777?signature=def',
      ],
    });

    const csv = [
      'EXPORTAR MANIFIESTO;2026-03-13 16:50:41;CONSOLIDADO',
      'EMPRESA;IFS PLUS;UNBOX 03.13.2026',
      'TRACKING;HAWB;REFERENCIA;SACA;PRECINTO SACA;SERVICE;SHIPPER;ID TYPE SHIPPER;ID NUMBER SHIPPER;COUNTRY;STATE;CITY;ZONE;ADDRESS;POSTAL CODE;WEIGHT;NOTE',
      buildRow({ HAWB: 'UBX-HELGA', SERVICE: 'TARIFA REGULAR', SHIPPER: 'POR DEFINIR', NOTE: 'SIN CODIGO' }),
    ].join('\n');

    const result = await service.processCsvContent(csv, {
      mode: 'sync',
      useHelga: true,
    });

    expect(helgaDigitacionService.findPackageDetailsByTracking).toHaveBeenCalledWith('UBX-HELGA');
    expect(prisma.package.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        trackingId: 'GFS-HELGA',
        description: 'Zapatos',
        weight: 1.7,
        provider: { connect: { id: 'provider-1' } },
      }),
    });
    expect(result.summary).toEqual(
      expect.objectContaining({
        helgaEnriched: 1,
        created: 1,
      }),
    );
    expect(result.rows[0].imageUrls).toEqual([
      'https://ifsplus.helgasys.com/descargar/347088?signature=abc',
      'https://ifsplus.helgasys.com/descargar/346777?signature=def',
    ]);
  });

  it('emits progress callbacks as rows are processed', async () => {
    const onRowProcessed = jest.fn();
    const onProgress = jest.fn();

    const csv = [
      'EXPORTAR MANIFIESTO;2026-03-13 16:50:41;CONSOLIDADO',
      'EMPRESA;IFS PLUS;UNBOX 03.13.2026',
      'TRACKING;HAWB;REFERENCIA;SACA;PRECINTO SACA;SERVICE;SHIPPER;ID TYPE SHIPPER;ID NUMBER SHIPPER;COUNTRY;STATE;CITY;ZONE;ADDRESS;POSTAL CODE;WEIGHT;NOTE',
      buildRow({ TRACKING: 'GFS-READY', HAWB: 'UBX-READY', SACA: 'BAG 1', SERVICE: 'TARIFA REGULAR', SHIPPER: 'POR DEFINIR', WEIGHT: '1.8', NOTE: 'UB72487' }),
      buildRow({ HAWB: 'UBX-NO-TRACK', SACA: 'BAG 1', SERVICE: 'TARIFA REGULAR', SHIPPER: 'POR DEFINIR', WEIGHT: '1.2', NOTE: 'UB72487' }),
    ].join('\n');

    await service.processCsvContent(csv, {
      mode: 'verify',
      useHelga: false,
      onRowProcessed,
      onProgress,
    });

    expect(onRowProcessed).toHaveBeenCalledTimes(2);
    expect(onProgress).toHaveBeenCalledTimes(2);
    expect(onProgress).toHaveBeenLastCalledWith(
      expect.objectContaining({
        processed: 2,
        total: 2,
        row: expect.objectContaining({ hawb: 'UBX-NO-TRACK', status: 'missing_tracking' }),
      }),
    );
  });

  it('fails sync when the default provider is not configured', async () => {
    prisma.provider.findUnique.mockResolvedValue(null);

    const csv = [
      'EXPORTAR MANIFIESTO;2026-03-13 16:50:41;CONSOLIDADO',
      'EMPRESA;IFS PLUS;UNBOX 03.13.2026',
      'TRACKING;HAWB;REFERENCIA;SACA;PRECINTO SACA;SERVICE;SHIPPER;ID TYPE SHIPPER;ID NUMBER SHIPPER;COUNTRY;STATE;CITY;ZONE;ADDRESS;POSTAL CODE;WEIGHT;NOTE',
      buildRow({ TRACKING: 'GFS-READY', HAWB: 'UBX-READY', SACA: 'BAG 1', SERVICE: 'TARIFA REGULAR', SHIPPER: 'POR DEFINIR', WEIGHT: '1.8', NOTE: 'UB72487' }),
    ].join('\n');

    await expect(
      service.processCsvContent(csv, {
        mode: 'sync',
        useHelga: false,
      }),
    ).rejects.toThrow('No default package provider found');
  });

  it('backfills provider for existing packages during sync', async () => {
    prisma.package.findMany.mockResolvedValue([
      { trackingId: 'GFS-EXISTING', userId: 'user-1', status: PackageStates.IN_PROVIDER, providerId: null },
    ]);
    prisma.user.findMany.mockResolvedValue([
      { id: 'user-1', code: 'UB72487', active: true },
    ]);

    const csv = [
      'EXPORTAR MANIFIESTO;2026-03-13 16:50:41;CONSOLIDADO',
      'EMPRESA;IFS PLUS;UNBOX 03.13.2026',
      'TRACKING;HAWB;REFERENCIA;SACA;PRECINTO SACA;SERVICE;SHIPPER;ID TYPE SHIPPER;ID NUMBER SHIPPER;COUNTRY;STATE;CITY;ZONE;ADDRESS;POSTAL CODE;WEIGHT;NOTE',
      buildRow({ TRACKING: 'GFS-EXISTING', HAWB: 'UBX-EXISTING', SACA: 'BAG 1', SERVICE: 'TARIFA REGULAR', SHIPPER: 'POR DEFINIR', WEIGHT: '1.5', NOTE: 'UB72487' }),
    ].join('\n');

    const result = await service.processCsvContent(csv, {
      mode: 'sync',
      useHelga: false,
    });

    expect(prisma.package.update).toHaveBeenCalledWith({
      where: { trackingId: 'GFS-EXISTING' },
      data: {
        provider: { connect: { id: 'provider-1' } },
      },
    });
    expect(result.summary).toEqual(
      expect.objectContaining({
        existing: 0,
        providerBackfilled: 1,
      }),
    );
    expect(result.rows[0]).toEqual(
      expect.objectContaining({
        status: 'provider_backfilled',
      }),
    );
  });
});
