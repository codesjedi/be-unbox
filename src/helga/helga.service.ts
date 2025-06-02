import { Inject, Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigType } from '@nestjs/config';
import { config } from 'src/config';

// Types
import { map } from 'rxjs';
import { OauthResponse } from './types/oauth-response.type';
import { ProcessType } from './types/process-types';

@Injectable()
export class HelgaService {
  private oauth!: OauthResponse;

  constructor(
    @Inject(config.KEY) private env: ConfigType<typeof config>,
    private httpService: HttpService,
  ) {
    // this.authenticate().subscribe((data) => {
    //   this.oauth = data;
    // });
  }

  get authHeader() {
    return {
      headers: {
        Authorization: `Bearer ${this.oauth.access_token}`,
      },
    };
  }

  authenticate() {
    const url = `${this.env.helga.host}/oauth/token`;
    const payload = {
      grant_type: 'password',
      client_id: this.env.helga.clientId,
      client_secret: this.env.helga.secret,
      username: this.env.helga.username,
      password: this.env.helga.password,
      scope: '',
    };

    return this.httpService
      .post<OauthResponse>(url, payload)
      .pipe(map((response) => response.data));
  }

  getPackages() {
    const url = `${this.env.helga.host}/api/casillero/clientes/historial/busqueda`;
    const payload = {
      pageSize: 50,
      tipo_proceso: ProcessType.TODOS,
      str_busqueda: '',
      fecha_inicial: '',
      fecha_final: '',
    };

    console.log('Fetching packages from Helga API', url);
    console.log(payload);
    console.log('-----------------------\n');

    return this.httpService
      .post(url, payload, this.authHeader)
      .pipe(map((response) => response.data));
  }
}
