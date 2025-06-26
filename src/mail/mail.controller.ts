import { Controller, Get } from '@nestjs/common';
import { MailService } from './mail.service';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';

@Controller('mail')
export class MailController {
  constructor(private mailService: MailService) {}

  // @Get()
  // @IsPublicApi()
  // testEmail() {
  //   return this.mailService.sendMail(
  //     'matias.acosta@vextar.lat',
  //     'Prueba 2',
  //     'package-received',
  //     {
  //       trackingId: 'alsjdf132432',
  //       customer: 'Matias',
  //       description: 'prueba context',
  //       weight: '2.5kg',
  //       normalPrice: 40,
  //       discountPrice: 39,
  //     },
  //   );
  // }
}
