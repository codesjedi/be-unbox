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
});
