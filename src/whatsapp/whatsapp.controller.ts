import { Controller, Get } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';

@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  // @Get()
  // @IsPublicApi()
  // testMessage() {
  //   const user: any = {
  //     name: 'Prueba',
  //     lastName: 'Prueba',
  //     id: 'd9636ed0-c97c-4be2-89fd-a6892e6c1549',
  //   };

  //   return this.whatsappService.sendInDepositTemplate(
  //     '595994633973',
  //     user,
  //     2,
  //     150000,
  //   );
  // }
}
