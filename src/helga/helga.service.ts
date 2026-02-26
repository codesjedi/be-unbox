import { Injectable } from '@nestjs/common';

import { HelgaApiService } from './helga-api.service';
import { HelgaAuthService } from './helga-auth.service';

@Injectable()
export class HelgaService {
  constructor(
    private readonly helgaAuthService: HelgaAuthService,
    private readonly helgaApiService: HelgaApiService,
  ) {}

  getAccessToken() {
    return this.helgaAuthService.getAccessToken();
  }

  getPackagesByTracking(tracking: string) {
    return this.helgaApiService.getHistorialByTracking(tracking);
  }
}
