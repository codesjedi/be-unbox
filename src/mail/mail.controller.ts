import { Controller, Get, Query } from '@nestjs/common';
import { MailService } from './mail.service';
import { EmailMessageListDto } from './types/MailMessageListDto';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('mail')
@ApiBearerAuth('access-token')
export class MailController {
  constructor(private mailService: MailService) {}

  @Get()
  getMails(@Query() params: EmailMessageListDto) {
    return this.mailService.findAll(params);
  }
}
