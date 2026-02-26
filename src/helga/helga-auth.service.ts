import { HttpService } from '@nestjs/axios';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { AxiosError } from 'axios';
import { lastValueFrom, map } from 'rxjs';

import { config } from 'src/config';
import { HelgaAuthError } from './errors/helga-auth.error';
import { OauthResponse } from './types/oauth-response.type';

@Injectable()
export class HelgaAuthService {
  private readonly logger = new Logger(HelgaAuthService.name);

  private accessToken: string | null = null;
  private expiresAtMs = 0;
  private authInFlight: Promise<string> | null = null;

  constructor(
    private readonly httpService: HttpService,
    @Inject(config.KEY) private readonly env: ConfigType<typeof config>,
  ) {}

  async getAccessToken(forceRefresh = false): Promise<string> {
    const now = Date.now();

    if (!forceRefresh && this.accessToken && now < this.expiresAtMs) {
      return this.accessToken;
    }

    if (!forceRefresh && this.authInFlight) {
      return this.authInFlight;
    }

    const request = (async () => {
      const oauth = await this.authenticate();
      const expiresInRaw = Number((oauth as any)?.expires_in);
      const expiresInSeconds =
        Number.isFinite(expiresInRaw) && expiresInRaw > 0
          ? expiresInRaw
          : 3600;

      this.accessToken = oauth.access_token;
      this.expiresAtMs =
        Date.now() + Math.max((expiresInSeconds - 60) * 1000, 60_000);

      return this.accessToken;
    })();

    this.authInFlight = request;

    try {
      return await request;
    } finally {
      this.authInFlight = null;
    }
  }

  async getAuthHeaders(forceRefresh = false): Promise<Record<string, string>> {
    const token = await this.getAccessToken(forceRefresh);

    return {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      Origin: this.env.helga.origin,
      'Content-Type': 'application/json',
    };
  }

  async getImageHeaders(forceRefresh = false): Promise<Record<string, string>> {
    const token = await this.getAccessToken(forceRefresh);

    return {
      Accept: 'application/json,image/*,*/*',
      Authorization: `Bearer ${token}`,
      Origin: this.env.helga.origin,
    };
  }

  private async authenticate(): Promise<OauthResponse> {
    const url = `${this.env.helga.host}/oauth/token`;
    const payload = {
      grant_type: 'password',
      client_id: this.env.helga.clientId,
      client_secret: this.env.helga.secret,
      username: this.env.helga.username,
      password: this.env.helga.password,
      scope: '',
    };

    this.logger.log('[Auth] Requesting Helga access token');

    try {
      return await lastValueFrom(
        this.httpService
          .post<OauthResponse>(url, payload, {
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              Origin: this.env.helga.origin,
            },
          })
          .pipe(map((response) => response.data)),
      );
    } catch (error) {
      const axiosError = error as AxiosError<any>;
      const responseData = axiosError.response?.data || {};
      const status = axiosError.response?.status;
      const errorCode = String(responseData?.error || '').toLowerCase();

      if (status === 400 && errorCode === 'invalid_grant') {
        throw new HelgaAuthError(
          `Helga OAuth invalid_grant: verify HELGA_USERNAME/HELGA_PASSWORD/HELGA_CLIENT_ID/HELGA_SECRET`,
        );
      }

      throw error;
    }
  }
}
