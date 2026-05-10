import { Body, Controller, Logger, Post, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';
import { Request } from 'express';

import { WebhookMockData } from './mock/webhook.data';
import { WebhookRequest } from './types/webhook-request.type';
import { WebhookService } from './webhook.service';
import { ManualService } from './manual.service';

@Controller('helga')
@ApiTags('Helga')
export class HelgaController {
  private readonly logger = new Logger(HelgaController.name);

  constructor(
    private manualService: ManualService,
    private webhookService: WebhookService,
  ) {}

  @Post()
  @IsPublicApi()
  createHelga(@Body() data: WebhookRequest, @Req() req: Request) {
    const requestInfo = {
      ip: req.ip,
      userAgent: req.get('user-agent') || null,
      xForwardedFor: req.get('x-forwarded-for') || null,
      contentType: req.get('content-type') || null,
    };
    const payload = data || WebhookMockData;

    this.logger.log(
      `[HELGA_WEBHOOK] Incoming request: ${JSON.stringify({
        tracking: payload.tracking || null,
        ip: requestInfo.ip || null,
        userAgent: requestInfo.userAgent,
      })}`,
    );

    return this.webhookService.handleWebhook(payload, requestInfo);
  }

  // @Post('migrate')
  // checkMisssingPackages() {
  //   return this.manualService.checkMissingPackages();
  // }
}
