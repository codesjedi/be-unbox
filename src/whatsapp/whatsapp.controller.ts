import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  Query,
} from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { ApiBearerAuth } from '@nestjs/swagger';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';

@Controller('whatsapp')
@ApiBearerAuth('access-token')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  @Get('webhook')
  @IsPublicApi()
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ) {
    return this.whatsappService.webhookAuth(mode, token, challenge);
  }

  @Post('webhook')
  @IsPublicApi()
  @HttpCode(200)
  handleIncomingEvents(@Body() body: any, @Headers() headers: any) {
    return this.whatsappService.handleWehbookEvent(body, headers);
  }
}
