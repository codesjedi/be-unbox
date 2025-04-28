import { Body, Controller, Get, Post } from '@nestjs/common';
import { HelgaService } from './helga.service';
import { ApiTags } from '@nestjs/swagger';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';

import { WebhookMockData } from './mock/webhook.data';
import { WebhookRequest } from './types/webhook-request.type';
import { WebhookService } from './webhook.service';

@Controller('helga')
@ApiTags('Helga')
export class HelgaController {
  constructor(
    private helgaService: HelgaService,
    private webhookService: WebhookService,
  ) {}

  @Post()
  @IsPublicApi()
  createHelga(@Body() data: WebhookRequest) {
    if (!data) data = WebhookMockData;

    return this.webhookService.handleWebhook(data);
  }

  @Get('token')
  @IsPublicApi()
  getToken() {
    return this.helgaService.authenticate();
  }

  @Get('packages')
  @IsPublicApi()
  getPackages() {
    return this.helgaService.getPackages();
  }
}
