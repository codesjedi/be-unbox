import { Controller, Get, Query } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('whatsapp')
@ApiBearerAuth('access-token')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  @Get()
  testMessage(@Query('userId') userId: string) {
    const user: any = {
      name: 'Prueba',
      lastName: 'Prueba',
      id: userId,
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
