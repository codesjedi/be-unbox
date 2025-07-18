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
      id: '32799de8-5297-4370-880f-76a564b34520',
    };

    return this.whatsappService.sendInDepositTemplate(
      '595994633973',
      user,
      2,
      100000,
      95000,
    );
  }
}
