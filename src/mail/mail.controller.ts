import { Controller, Get } from '@nestjs/common';
import { MailService } from './mail.service';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';

@Controller('mail')
export class MailController {
  constructor(private mailService: MailService) {}

  @Get()
  // @IsPublicApi()
  testEmail() {
    return this.mailService.sendWelcomeEmail(
      'matias.acosta@vextar.lat',
      'Prueba',
    );
  }
}
