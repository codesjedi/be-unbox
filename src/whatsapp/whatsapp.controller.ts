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
      id: '99fb729d-54fc-4275-bc63-179490bbb9de',
    };

    return this.whatsappService.sendInDepositTemplate(
      '595994633973',
      user,
      2,
      150000,
    );
  }
}
