import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { AwsWebhooksService } from './aws-webhooks.service';
import { ApiTags } from '@nestjs/swagger';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';

@Controller('aws-webhooks')
@ApiTags('AWS Webhooks')
export class AwsWebhooksController {
  constructor(private webhooksService: AwsWebhooksService) {}

  @Post('ses-notifications')
  @HttpCode(HttpStatus.OK)
  @IsPublicApi()
  async handleSesNotification(@Body() body: string) {
    const parsedBody = JSON.parse(body);
    return this.webhooksService.handleSesNotification(parsedBody);
  }
}
