import { Controller, Get } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  @Get()
  @IsPublicApi()
  testMessage() {
    const user: any = {
      name: 'Prueba',
      lastName: 'Prueba',
      id: 'e04de44c-7c52-4a3c-8989-2ee1bed7764f',
    };

    return this.whatsappService.sendInDepositTemplate(
      '595994633973',
      user,
      2,
      150000,
    );
  }
}
