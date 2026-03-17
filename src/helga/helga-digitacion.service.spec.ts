import { ConfigType } from '@nestjs/config';

import { config } from 'src/config';
import { HelgaDigitacionService } from './helga-digitacion.service';

describe('HelgaDigitacionService', () => {
  const env = {
    helga: {
      host: 'https://ifsplus.helgasys.com',
      scraperUsername: 'user@example.com',
      scraperPassword: 'secret',
    },
  } as unknown as ConfigType<typeof config>;

  it('builds a stable digitacion sourceRef from file id', () => {
    expect(
      HelgaDigitacionService.buildDigitacionSourceRef({
        id: 346394,
        urlImagen:
          'https://ifsplus.helgasys.com/descargar/346394?signature=abc123',
      }),
    ).toBe('helga-digitacion:346394');
  });

  it('falls back to the clean download path when file id is missing', () => {
    expect(
      HelgaDigitacionService.buildDigitacionSourceRef({
        urlImagen:
          'https://ifsplus.helgasys.com/descargar/346394?signature=abc123',
      }),
    ).toBe('helga-digitacion:/descargar/346394');
  });

  it('extracts unique image refs from an exact tracking match', () => {
    const service = new HelgaDigitacionService(env);

    const refs = service.extractImageRefsFromSearchResponse(
      {
        envios_casillero: [
          {
            tracking_tienda_casillero: 'TRACK-1',
            archivos_paquete: [
              {
                id: 10,
                nombre: 'front.jpg',
                urlImagen:
                  'https://ifsplus.helgasys.com/descargar/10?signature=abc',
              },
              {
                id: 10,
                nombre: 'front.jpg',
                urlImagen:
                  'https://ifsplus.helgasys.com/descargar/10?signature=def',
              },
              {
                id: 11,
                nombre: 'back.jpg',
                urlImagen:
                  'https://ifsplus.helgasys.com/descargar/11?signature=xyz',
              },
            ],
          },
          {
            tracking_tienda_casillero: 'TRACK-2',
            archivos_paquete: [
              {
                id: 99,
                nombre: 'other.jpg',
                urlImagen:
                  'https://ifsplus.helgasys.com/descargar/99?signature=zzz',
              },
            ],
          },
        ],
      },
      'TRACK-1',
    );

    expect(refs).toEqual([
      {
        sourceRef: 'helga-digitacion:10',
        imageUrl: 'https://ifsplus.helgasys.com/descargar/10?signature=abc',
        fileName: 'front.jpg',
      },
      {
        sourceRef: 'helga-digitacion:11',
        imageUrl: 'https://ifsplus.helgasys.com/descargar/11?signature=xyz',
        fileName: 'back.jpg',
      },
    ]);
  });

  it('extracts package details from a digitacion row and normalizes the UB code', () => {
    const service = new HelgaDigitacionService(env);

    const details = service.extractPackageDetailsFromSearchResponse(
      {
        envios_casillero: [
          {
            tracking_tienda_casillero: 'TRACK-1',
            hawb: 'UBX-TRACK-1',
            contenido: 'Laptop',
            peso: '0',
            codigo_cliente: 'UB 16206',
          },
        ],
      } as any,
      'TRACK-1',
    );

    expect(details).toEqual({
      trackingId: 'TRACK-1',
      hawb: 'UBX-TRACK-1',
      rawClientCode: 'UB 16206',
      normalizedUbCode: 'UB16206',
      description: 'Laptop',
      weight: 0.1,
      imageUrls: [],
    });
  });

  it('extracts package details when the search key is the hawb instead of the real tracking', () => {
    const service = new HelgaDigitacionService(env);

    const details = service.extractPackageDetailsFromSearchResponse(
      {
        envios_casillero: [
          {
            tracking_tienda_casillero: 'GFS01038413326784',
            hawb: 'UBX48308343',
            contenido: 'Ropa',
            peso: '1.4',
            notas_digitacion: 'UB69328',
            archivos_paquete: [
              { urlImagen: 'https://ifsplus.helgasys.com/descargar/1?signature=abc' },
              { urlImagen: 'https://ifsplus.helgasys.com/descargar/2?signature=def' },
            ],
          },
        ],
      } as any,
      'UBX48308343',
    );

    expect(details).toEqual({
      trackingId: 'GFS01038413326784',
      hawb: 'UBX48308343',
      rawClientCode: 'UB69328',
      normalizedUbCode: 'UB69328',
      description: 'Ropa',
      weight: 1.4,
      imageUrls: [
        'https://ifsplus.helgasys.com/descargar/1?signature=abc',
        'https://ifsplus.helgasys.com/descargar/2?signature=def',
      ],
    });
  });

  it('retries digitacion details lookup after a 429 response', async () => {
    const service = new HelgaDigitacionService(env);
    const client = {} as any;
    const jar = {} as any;

    const loginSpy = jest.spyOn(service as any, 'login').mockResolvedValue(undefined);
    const fetchSpy = jest
      .spyOn(service as any, 'fetchPackagesByTracking')
      .mockRejectedValueOnce(new Error('Rate limited by Helga digitacion (429)'))
      .mockResolvedValueOnce({
        envios_casillero: [
          {
            tracking_tienda_casillero: 'TRACK-1',
            hawb: 'UBX-TRACK-1',
            contenido: 'Phone',
            peso: '2.4',
            codigo_cliente: 'UB72487 -',
          },
        ],
      });
    jest.spyOn(service as any, 'createClient').mockReturnValue(client);
    jest.spyOn(service as any, 'sleep').mockResolvedValue(undefined);

    const details = await service.findPackageDetailsByTracking('TRACK-1');

    expect(loginSpy).toHaveBeenCalled();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(details).toEqual({
      trackingId: 'TRACK-1',
      hawb: 'UBX-TRACK-1',
      rawClientCode: 'UB72487 -',
      normalizedUbCode: 'UB72487',
      description: 'Phone',
      weight: 2.4,
      imageUrls: [],
    });
  });

  it('reuses the authenticated digitacion session across detail lookups', async () => {
    const service = new HelgaDigitacionService(env);

    jest.spyOn(service as any, 'createClient').mockReturnValue({} as any);
    const loginSpy = jest.spyOn(service as any, 'login').mockResolvedValue(undefined);
    jest
      .spyOn(service as any, 'fetchPackagesByTrackingWithRetry')
      .mockResolvedValue({
        envios_casillero: [
          {
            tracking_tienda_casillero: 'TRACK-1',
            contenido: 'Phone',
            peso: '2.4',
            codigo_cliente: 'UB72487',
          },
        ],
      });

    await service.findPackageDetailsByTracking('TRACK-1');
    await service.findPackageDetailsByTracking('TRACK-1');

    expect(loginSpy).toHaveBeenCalledTimes(1);
  });
});
