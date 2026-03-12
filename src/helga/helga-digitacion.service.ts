import axios, { AxiosInstance } from 'axios';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';

import { config } from 'src/config';

interface CookieEntry {
  name: string;
  value: string;
}

interface HelgaDigitacionFile {
  id?: number;
  nombre?: string;
  urlImagen?: string;
}

interface HelgaDigitacionRow {
  tracking_tienda_casillero: string;
  archivos_paquete?: HelgaDigitacionFile[];
}

interface HelgaDigitacionSearchResponse {
  envios_casillero: HelgaDigitacionRow[];
}

export interface HelgaDigitacionImageRef {
  sourceRef: string;
  imageUrl: string;
  fileName?: string;
}

class CookieJar {
  private readonly cookies = new Map<string, string>();

  upsertMany(setCookieHeaders: string[] = []) {
    for (const header of setCookieHeaders) {
      const { name, value } = parseSetCookie(header);
      this.cookies.set(name, value);
    }
  }

  get(name: string) {
    return this.cookies.get(name);
  }

  toHeader() {
    return [...this.cookies.entries()]
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
  }
}

function extractCsrfToken(html: string): string {
  const inputMatch = html.match(/name="_token"\s+value="([^"]+)"/i);
  if (inputMatch?.[1]) return inputMatch[1];

  const metaMatch = html.match(/name="csrf-token"\s+content="([^"]+)"/i);
  if (metaMatch?.[1]) return metaMatch[1];

  throw new Error('CSRF token not found in Helga login page');
}

function parseSetCookie(rawCookie: string): CookieEntry {
  const pair = rawCookie.split(';', 1)[0];
  const separatorIndex = pair.indexOf('=');
  if (separatorIndex === -1) {
    throw new Error(`Invalid Set-Cookie header: ${rawCookie}`);
  }

  return {
    name: pair.slice(0, separatorIndex),
    value: pair.slice(separatorIndex + 1),
  };
}

@Injectable()
export class HelgaDigitacionService {
  private readonly logger = new Logger(HelgaDigitacionService.name);
  private readonly loginPath = '/login';
  private readonly searchPath = '/casillero/digitacion-paquetes/getPaquetesDigitados';
  private readonly homePath = '/casillero/digitacion-paquetes/home';

  constructor(
    @Inject(config.KEY) private readonly env: ConfigType<typeof config>,
  ) {}

  hasCredentials() {
    return Boolean(this.env.helga.scraperUsername && this.env.helga.scraperPassword);
  }

  async findImageRefsByTracking(trackingId: string): Promise<HelgaDigitacionImageRef[]> {
    const tracking = (trackingId || '').trim();
    if (!tracking) return [];

    if (!this.hasCredentials()) {
      this.logger.warn('[Digitacion] HELGA_SCRAPER_USERNAME/PASSWORD missing. Skipping fallback.');
      return [];
    }

    const client = this.createClient();
    const jar = new CookieJar();

    await this.login(client, jar);
    const response = await this.fetchPackagesByTracking(client, jar, tracking);
    return this.extractImageRefsFromSearchResponse(response, tracking);
  }

  extractImageRefsFromSearchResponse(
    response: HelgaDigitacionSearchResponse,
    trackingId: string,
  ): HelgaDigitacionImageRef[] {
    const normalizedTracking = (trackingId || '').trim().toLowerCase();
    const rows = Array.isArray(response?.envios_casillero)
      ? response.envios_casillero
      : [];

    const refs = new Map<string, HelgaDigitacionImageRef>();

    for (const row of rows) {
      const rowTracking = String(row?.tracking_tienda_casillero || '')
        .trim()
        .toLowerCase();
      if (rowTracking !== normalizedTracking) continue;

      const files = Array.isArray(row.archivos_paquete) ? row.archivos_paquete : [];
      for (const file of files) {
        const imageUrl = String(file?.urlImagen || '').trim();
        if (!imageUrl) continue;

        const sourceRef = HelgaDigitacionService.buildDigitacionSourceRef(file);
        if (!sourceRef || refs.has(sourceRef)) continue;

        refs.set(sourceRef, {
          sourceRef,
          imageUrl,
          fileName: file?.nombre?.trim() || undefined,
        });
      }
    }

    return [...refs.values()];
  }

  static buildDigitacionSourceRef(file: HelgaDigitacionFile): string | null {
    if (typeof file?.id === 'number' && Number.isFinite(file.id)) {
      return `helga-digitacion:${file.id}`;
    }

    const imageUrl = String(file?.urlImagen || '').trim();
    if (!imageUrl) return null;

    try {
      const parsed = new URL(imageUrl);
      return `helga-digitacion:${parsed.pathname}`;
    } catch {
      const cleanUrl = imageUrl.split('?')[0];
      const hostIndex = cleanUrl.indexOf('://');
      if (hostIndex !== -1) {
        const pathStart = cleanUrl.indexOf('/', hostIndex + 3);
        return `helga-digitacion:${pathStart === -1 ? '/' : cleanUrl.slice(pathStart)}`;
      }

      return `helga-digitacion:${cleanUrl.startsWith('/') ? cleanUrl : `/${cleanUrl}`}`;
    }
  }

  private createClient() {
    return axios.create({
      baseURL: this.env.helga.host,
      validateStatus: () => true,
      maxRedirects: 0,
      headers: {
        Accept: 'application/json, text/plain, */*',
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36',
      },
    });
  }

  private async login(client: AxiosInstance, jar: CookieJar) {
    const loginPage = await client.get<string>(this.loginPath, {
      responseType: 'text',
    });
    jar.upsertMany(loginPage.headers['set-cookie'] as string[] | undefined);
    const csrfToken = extractCsrfToken(loginPage.data);

    const body = new URLSearchParams({
      _token: csrfToken,
      email: this.env.helga.scraperUsername,
      password: this.env.helga.scraperPassword,
    });

    const loginResponse = await client.post(this.loginPath, body.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: jar.toHeader(),
        Referer: `${this.env.helga.host}${this.loginPath}`,
        Origin: this.env.helga.host,
      },
    });

    jar.upsertMany(loginResponse.headers['set-cookie'] as string[] | undefined);

    if (![204, 302, 303].includes(loginResponse.status)) {
      throw new Error(`Helga digitacion login failed with status ${loginResponse.status}`);
    }

    const redirectPath = loginResponse.headers.location || this.homePath;
    const homeResponse = await client.get(redirectPath, {
      headers: {
        Cookie: jar.toHeader(),
        Referer: `${this.env.helga.host}${this.loginPath}`,
      },
    });
    jar.upsertMany(homeResponse.headers['set-cookie'] as string[] | undefined);
  }

  private async fetchPackagesByTracking(
    client: AxiosInstance,
    jar: CookieJar,
    trackingId: string,
  ): Promise<HelgaDigitacionSearchResponse> {
    const xsrfToken = decodeURIComponent(jar.get('XSRF-TOKEN') || '');
    const response = await client.post<HelgaDigitacionSearchResponse>(
      this.searchPath,
      {
        fecha_desde: '',
        fecha_hasta: '',
        cliente: '',
        contenido: '',
        tracking: trackingId,
        usuario: '',
        estado_guia: '',
        usuario_ultima_modificacion: '',
        itemsPerPage: 10,
        getTotalItems: false,
      },
      {
        headers: {
          Cookie: jar.toHeader(),
          Origin: this.env.helga.host,
          Referer: `${this.env.helga.host}${this.homePath}`,
          'Content-Type': 'application/json;charset=UTF-8',
          'X-Requested-With': 'XMLHttpRequest',
          'X-XSRF-TOKEN': xsrfToken,
        },
      },
    );

    if (response.status === 419) {
      throw new Error('CSRF token mismatch');
    }

    if (response.status === 429) {
      throw new Error('Rate limited by Helga digitacion (429)');
    }

    if (response.status !== 200) {
      throw new Error(`Helga digitacion search failed with status ${response.status}`);
    }

    return response.data;
  }
}
