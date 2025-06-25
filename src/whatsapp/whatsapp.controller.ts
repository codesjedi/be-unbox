import { Controller, Get } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  @Get()
  // @IsPublicApi()
  testMessage() {
    return this.whatsappService.testTemplate('595994633973');
  }

  @Get('hello')
  // @IsPublicApi()
  helloWorld() {
    return this.whatsappService.helloWorld('595994633973');
  }
}
