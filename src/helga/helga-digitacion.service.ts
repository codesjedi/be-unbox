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
  hawb?: string | null;
  archivos_paquete?: HelgaDigitacionFile[];
  codigo_cliente?: string | null;
  notas_digitacion?: string | null;
  contenido?: string | null;
  peso?: string | number | null;
  casillero?: {
    cliente_v2?: {
      codigo_casillero?: string | null;
    } | null;
  } | null;
}

interface HelgaDigitacionSearchResponse {
  envios_casillero: HelgaDigitacionRow[];
}

export interface HelgaDigitacionImageRef {
  sourceRef: string;
  imageUrl: string;
  fileName?: string;
}

export interface HelgaDigitacionPackageDetails {
  trackingId: string;
  hawb: string;
  rawClientCode: string;
  normalizedUbCode: string | null;
  description: string;
  weight: number;
  imageUrls: string[];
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

interface DigitacionSession {
  client: AxiosInstance;
  jar: CookieJar;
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
  private sessionPromise: Promise<DigitacionSession> | null = null;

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

    let session = await this.getSession();
    let response: HelgaDigitacionSearchResponse;

    try {
      response = await this.fetchPackagesByTrackingWithRetry(session.client, session.jar, tracking);
    } catch (error) {
      if (!String((error as Error)?.message || '').includes('CSRF token mismatch')) {
        throw error;
      }

      session = await this.getSession(true);
      response = await this.fetchPackagesByTrackingWithRetry(session.client, session.jar, tracking);
    }

    return this.extractImageRefsFromSearchResponse(response, tracking);
  }

  async findPackageDetailsByTracking(
    trackingId: string,
  ): Promise<HelgaDigitacionPackageDetails | null> {
    const tracking = (trackingId || '').trim();
    if (!tracking) return null;

    if (!this.hasCredentials()) {
      this.logger.warn('[Digitacion] HELGA_SCRAPER_USERNAME/PASSWORD missing. Skipping fallback.');
      return null;
    }

    let session = await this.getSession();
    let response;

    try {
      response = await this.fetchPackagesByTrackingWithRetry(
        session.client,
        session.jar,
        tracking,
      );
    } catch (error) {
      if (!String((error as Error)?.message || '').includes('CSRF token mismatch')) {
        throw error;
      }

      session = await this.getSession(true);
      response = await this.fetchPackagesByTrackingWithRetry(
        session.client,
        session.jar,
        tracking,
      );
    }

    return this.extractPackageDetailsFromSearchResponse(response, tracking);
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

  extractPackageDetailsFromSearchResponse(
    response: HelgaDigitacionSearchResponse,
    searchKey: string,
  ): HelgaDigitacionPackageDetails | null {
    const normalizedSearchKey = (searchKey || '').trim().toLowerCase();
    const rows = Array.isArray(response?.envios_casillero)
      ? response.envios_casillero
      : [];

    const row = rows.find((item) => {
      const rowTracking = String(item?.tracking_tienda_casillero || '')
        .trim()
        .toLowerCase();
      const rowHawb = String(item?.hawb || '').trim().toLowerCase();
      return rowTracking === normalizedSearchKey || rowHawb === normalizedSearchKey;
    });

    if (!row) return null;

    const rawClientCode = String(
      row.notas_digitacion ||
      row.codigo_cliente ||
      row.casillero?.cliente_v2?.codigo_casillero ||
      '',
    ).trim();
    const description = String(row.contenido || '').trim();
    const rawWeight = typeof row.peso === 'number' ? row.peso : Number(String(row.peso || '').trim().replace(',', '.'));
    const weight =
      Number.isFinite(rawWeight) && rawWeight > 0
        ? rawWeight
        : 0.1;

    return {
      trackingId: String(row.tracking_tienda_casillero || '').trim() || searchKey.trim(),
      hawb: String(row.hawb || '').trim() || searchKey.trim(),
      rawClientCode,
      normalizedUbCode: this.normalizeUbCode(rawClientCode),
      description,
      weight,
      imageUrls: (Array.isArray(row.archivos_paquete) ? row.archivos_paquete : [])
        .map((file) => String(file?.urlImagen || '').trim())
        .filter((value) => value.length > 0),
    };
  }

  async downloadImage(imageUrl: string): Promise<{
    buffer: Buffer;
    mimeType: string;
    fileName: string;
    sourceUrl: string;
  }> {
    if (!this.hasCredentials()) {
      throw new Error('HELGA_SCRAPER_USERNAME/PASSWORD not configured');
    }

    let session = await this.getSession();
    let response = await this.fetchImage(session, imageUrl);

    if (response.status === 419) {
      session = await this.getSession(true);
      response = await this.fetchImage(session, imageUrl);
    }

    if (response.status !== 200) {
      throw new Error(`Request failed with status code ${response.status}`);
    }

    const rawContentType = String(response.headers['content-type'] || '').split(';')[0].trim();
    const mimeType = rawContentType || 'application/octet-stream';
    const cleanUrl = imageUrl.split('?')[0];
    const fromPath = cleanUrl.substring(cleanUrl.lastIndexOf('/') + 1);
    const fileName = fromPath && fromPath.includes('.') ? fromPath : `helga-image-${Date.now()}.bin`;

    return {
      buffer: Buffer.from(response.data),
      mimeType,
      fileName,
      sourceUrl: imageUrl,
    };
  }

  private async fetchImage(session: DigitacionSession, imageUrl: string) {
    return session.client.get(imageUrl, {
      headers: {
        Cookie: session.jar.toHeader(),
        Accept: 'image/*,*/*',
      },
      responseType: 'arraybuffer',
      timeout: 10000,
    });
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

  private normalizeUbCode(value: string): string | null {
    const raw = String(value || '').toUpperCase().trim();
    if (!raw) return null;

    const direct = raw.replace(/\s+/g, '');
    if (/^UB\d+$/.test(direct)) return direct;

    const embedded = raw.match(/UB\s*-?\s*(\d+)/i);
    if (embedded?.[1]) return `UB${embedded[1]}`;

    return null;
  }

  private async getSession(forceRefresh = false): Promise<DigitacionSession> {
    if (!forceRefresh && this.sessionPromise) {
      return this.sessionPromise;
    }

    const session = (async () => {
      const client = this.createClient();
      const jar = new CookieJar();
      await this.login(client, jar);

      return { client, jar };
    })();

    this.sessionPromise = session;

    try {
      return await session;
    } catch (error) {
      this.sessionPromise = null;
      throw error;
    }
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

  private async fetchPackagesByTrackingWithRetry(
    client: AxiosInstance,
    jar: CookieJar,
    trackingId: string,
    maxAttempts = 3,
  ): Promise<HelgaDigitacionSearchResponse> {
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await this.fetchPackagesByTracking(client, jar, trackingId);
      } catch (error) {
        if (
          !String((error as Error)?.message || '').includes('429') ||
          attempt === maxAttempts
        ) {
          throw error;
        }

        await this.sleep(attempt * 1000);
      }
    }

    throw new Error('Unexpected digitacion retry flow');
  }

  private sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
