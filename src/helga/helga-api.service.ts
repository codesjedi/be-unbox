import { HttpService } from '@nestjs/axios';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { AxiosError, AxiosResponse } from 'axios';
import { lastValueFrom, map } from 'rxjs';

import { config } from 'src/config';
import { HelgaAuthService } from './helga-auth.service';
import {
  HelgaHistorialItem,
  HelgaHistorialResponse,
  HelgaImageField,
} from './types/helga-historial.type';
import { ProcessType } from './types/process-types';

@Injectable()
export class HelgaApiService {
  private readonly logger = new Logger(HelgaApiService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly helgaAuthService: HelgaAuthService,
    @Inject(config.KEY) private readonly env: ConfigType<typeof config>,
  ) {}

  async getHistorialByTracking(tracking: string): Promise<HelgaHistorialItem[]> {
    const payload = {
      pageSize: 50,
      tipo_proceso: ProcessType.TODOS,
      str_busqueda: tracking,
      fecha_inicial: '',
      fecha_final: '',
    };

    const url = `${this.env.helga.host}/api/casillero/clientes/historial/busqueda`;
    const data = await this.requestWithAuthRetry<HelgaHistorialResponse>(
      (headers) =>
        lastValueFrom(
          this.httpService
            .post<HelgaHistorialResponse>(url, payload, {
              headers,
            })
            .pipe(map((response) => response.data)),
        ),
      'json',
    );

    return (data?.datos?.data || []).filter((item) => {
      const itemTracking = (item.tracking_tienda_casillero || '').trim();
      return itemTracking.toLowerCase() === tracking.trim().toLowerCase();
    });
  }

  normalizeImageUrls(image: HelgaImageField): string[] {
    const asArray = Array.isArray(image) ? image : [image];

    const urls = asArray
      .filter((value): value is string => typeof value === 'string')
      .map((value) => value.trim())
      .filter((value) => value.length > 0)
      .map((value) => this.resolveHelgaUrl(value));

    return [...new Set(urls)];
  }

  async downloadImage(imageUrl: string) {
    const finalUrl = this.resolveHelgaUrl(imageUrl);

    const response = await this.requestWithAuthRetry<AxiosResponse<ArrayBuffer>>(
      async (headers) =>
        await lastValueFrom(
          this.httpService.get<ArrayBuffer>(finalUrl, {
            headers,
            timeout: Number(this.env.helga.imageSyncTimeoutMs || '10000'),
            responseType: 'arraybuffer',
          }),
        ),
      'image',
    );

    const rawContentType = String(response.headers['content-type'] || '').split(';')[0].trim();
    const mimeType = rawContentType || 'application/octet-stream';
    const fileName = this.extractFileName(finalUrl, mimeType);

    return {
      sourceUrl: finalUrl,
      mimeType,
      fileName,
      buffer: Buffer.from(response.data),
    };
  }

  private resolveHelgaUrl(value: string): string {
    if (value.startsWith('http://') || value.startsWith('https://')) {
      return value;
    }

    const host = this.env.helga.host.replace(/\/$/, '');
    const normalizedPath = value.startsWith('/') ? value : `/${value}`;
    return `${host}${normalizedPath}`;
  }

  private extractFileName(url: string, mimeType: string): string {
    const cleanUrl = url.split('?')[0];
    const fromPath = cleanUrl.substring(cleanUrl.lastIndexOf('/') + 1);

    if (fromPath && fromPath.includes('.')) {
      return fromPath;
    }

    const extensionMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };

    const extension = extensionMap[mimeType] || 'bin';
    return `helga-image-${Date.now()}.${extension}`;
  }

  private async requestWithAuthRetry<T>(
    request: (headers: Record<string, string>) => Promise<T>,
    headersType: 'json' | 'image' = 'json',
  ): Promise<T> {
    const getHeaders = (forceRefresh: boolean) =>
      headersType === 'json'
        ? this.helgaAuthService.getAuthHeaders(forceRefresh)
        : this.helgaAuthService.getImageHeaders(forceRefresh);

    try {
      const headers = await getHeaders(false);
      return await request(headers);
    } catch (error) {
      const status = (error as AxiosError)?.response?.status;
      if (status !== 401) throw error;

      this.logger.warn('[Auth] Helga request returned 401. Refreshing token and retrying once');
      const headers = await getHeaders(true);
      return request(headers);
    }
  }
}
