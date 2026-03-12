import { ConfigType } from '@nestjs/config';

import { config } from 'src/config';
import { HelgaDigitacionService } from './helga-digitacion.service';
import { HelgaImageSyncService } from './helga-image-sync.service';

describe('HelgaImageSyncService', () => {
  const prisma = {
    user: {
      findUnique: jest.fn(),
    },
  };

  const helgaApiService = {
    getHistorialByTracking: jest.fn(),
    downloadImage: jest.fn(),
    normalizeImageUrls: jest.fn(),
  };

  const packageImagesService = {
    hasImageBySourceRef: jest.fn(),
    uploadFromBuffer: jest.fn(),
    uploadFromRemoteUrl: jest.fn(),
  };

  const helgaDigitacionService = {
    hasCredentials: jest.fn(),
    findImageRefsByTracking: jest.fn(),
  };

  const env = {
    helga: {
      imageSyncEnabled: 'true',
      imageBackfillBatch: '100',
    },
  } as unknown as ConfigType<typeof config>;

  let service: HelgaImageSyncService;

  beforeEach(() => {
    jest.resetAllMocks();
    process.env.SYSTEM_USER_ID = 'system-user';
    prisma.user.findUnique.mockResolvedValue({ id: 'system-user', active: true });
    helgaApiService.normalizeImageUrls.mockReturnValue([]);
    helgaApiService.getHistorialByTracking.mockResolvedValue([]);
    helgaDigitacionService.hasCredentials.mockReturnValue(true);
    helgaDigitacionService.findImageRefsByTracking.mockResolvedValue([]);
    packageImagesService.hasImageBySourceRef.mockResolvedValue(false);
    packageImagesService.uploadFromRemoteUrl.mockResolvedValue({
      created: true,
      deduplicated: false,
    });

    service = new HelgaImageSyncService(
      prisma as any,
      helgaApiService as any,
      packageImagesService as any,
      helgaDigitacionService as any,
      env,
    );
  });

  it('uses digitacion fallback when payload and history do not produce image candidates', async () => {
    helgaDigitacionService.findImageRefsByTracking.mockResolvedValue([
      {
        sourceRef: 'helga-digitacion:346394',
        imageUrl: 'https://ifsplus.helgasys.com/descargar/346394?signature=abc',
      },
    ]);

    const result = await service.syncPackageImages({
      packageId: 'pkg-1',
      tracking: 'TRACK-1',
      webhookPayload: {},
    });

    expect(helgaDigitacionService.findImageRefsByTracking).toHaveBeenCalledWith('TRACK-1');
    expect(packageImagesService.uploadFromRemoteUrl).toHaveBeenCalledWith(
      'pkg-1',
      'https://ifsplus.helgasys.com/descargar/346394?signature=abc',
      'system-user',
      {
        source: 'HELGA',
        sourceRef: 'helga-digitacion:346394',
      },
    );
    expect(result).toEqual({ synced: 1, deduplicated: 0, failed: 0, skipped: 0 });
  });

  it('does not use digitacion fallback when history already deduplicated an image', async () => {
    helgaApiService.normalizeImageUrls.mockReturnValueOnce([]);
    helgaApiService.normalizeImageUrls.mockReturnValueOnce([
      'https://ifsplus.helgasys.com/descargar/345469?signature=abc',
    ]);
    helgaApiService.getHistorialByTracking.mockResolvedValue([{ imagen: '/descargar/345469' }]);
    packageImagesService.hasImageBySourceRef.mockResolvedValue(true);

    const result = await service.syncPackageImages({
      packageId: 'pkg-1',
      tracking: 'TRACK-1',
      webhookPayload: {},
    });

    expect(helgaDigitacionService.findImageRefsByTracking).not.toHaveBeenCalled();
    expect(result).toEqual({ synced: 0, deduplicated: 1, failed: 0, skipped: 0 });
  });

  it('skips digitacion fallback when scraper credentials are missing', async () => {
    helgaDigitacionService.hasCredentials.mockReturnValue(false);

    const result = await service.syncPackageImages({
      packageId: 'pkg-1',
      tracking: 'TRACK-1',
      webhookPayload: {},
    });

    expect(helgaDigitacionService.findImageRefsByTracking).not.toHaveBeenCalled();
    expect(result).toEqual({ synced: 0, deduplicated: 0, failed: 0, skipped: 1 });
  });

  it('deduplicates digitacion images by stable sourceRef even if signatures change', async () => {
    helgaDigitacionService.findImageRefsByTracking.mockResolvedValue([
      {
        sourceRef: 'helga-digitacion:346394',
        imageUrl: 'https://ifsplus.helgasys.com/descargar/346394?signature=first',
      },
      {
        sourceRef: 'helga-digitacion:346394',
        imageUrl: 'https://ifsplus.helgasys.com/descargar/346394?signature=second',
      },
    ]);
    packageImagesService.hasImageBySourceRef
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    const result = await service.syncPackageImages({
      packageId: 'pkg-1',
      tracking: 'TRACK-1',
      webhookPayload: {},
    });

    expect(packageImagesService.uploadFromRemoteUrl).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ synced: 1, deduplicated: 1, failed: 0, skipped: 0 });
  });
});
