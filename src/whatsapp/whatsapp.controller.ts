import { Body, Controller, Get, HttpCode, Post, Query } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';
import { WebhookService } from './services/webhook.service';
import { WhatsappMessageListDto } from './types/WhatsappMessagesList.dto';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { Permissions } from 'src/auth/types/permissions.enum';

@Controller('whatsapp')
@ApiBearerAuth('access-token')
export class WhatsappController {
  constructor(
    private readonly whatsappService: WhatsappService,
    private readonly webhookService: WebhookService,
  ) {}

  @Get('messages')
  @RequirePermissions(Permissions.NOTIFICATIONS_WHATSAPP_GET)
  findAll(@Query() params: WhatsappMessageListDto) {
    return this.whatsappService.getMessages(params);
  }

  @Get('webhook')
  @IsPublicApi()
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ) {
    return this.webhookService.webhookAuth(mode, token, challenge);
  }

  @Post('webhook')
  @IsPublicApi()
  @HttpCode(200)
  handleIncomingEvents(@Body() body: any) {
    return this.webhookService.handleWehbookEvent(body);
  }

  @Post('new-template')
  @IsPublicApi()
  testNewTemplate(@Body() body: any) {
    console.log(body);
  }
}
