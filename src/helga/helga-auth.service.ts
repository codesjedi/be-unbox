import { HttpService } from '@nestjs/axios';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { lastValueFrom, map } from 'rxjs';

import { config } from 'src/config';
import { OauthResponse } from './types/oauth-response.type';

@Injectable()
export class HelgaAuthService {
  private readonly logger = new Logger(HelgaAuthService.name);

  private accessToken: string | null = null;
  private expiresAtMs = 0;

  constructor(
    private readonly httpService: HttpService,
    @Inject(config.KEY) private readonly env: ConfigType<typeof config>,
  ) {}

  async getAccessToken(forceRefresh = false): Promise<string> {
    const now = Date.now();

    if (!forceRefresh && this.accessToken && now < this.expiresAtMs) {
      return this.accessToken;
    }

    const oauth = await this.authenticate();
    this.accessToken = oauth.access_token;
    this.expiresAtMs = now + Math.max((oauth.expires_in - 60) * 1000, 60_000);

    return this.accessToken;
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

    return lastValueFrom(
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
  }
}
