import { Body, Controller, Get, Post, Query, Req } from '@nestjs/common';
import { MailService } from './mail.service';
import { EmailMessageListDto } from './types/MailMessageListDto';
import { ApiBearerAuth } from '@nestjs/swagger';

import { Request } from 'express';
import { User } from '@prisma/client';

import { BulkMailDto } from './types/BulkMailDto';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { Permissions } from 'src/auth/types/permissions.enum';

@Controller('mail')
@ApiBearerAuth('access-token')
export class MailController {
  constructor(private mailService: MailService) {}

  @Get()
  @RequirePermissions(Permissions.NOTIFICATIONS_EMAILS_GET)
  getMails(@Query() params: EmailMessageListDto) {
    return this.mailService.findAll(params);
  }

  @Post('bulk/preview')
  bulkMailPreview(@Body() params: BulkMailDto) {
    return this.mailService.bulkMailPreview(params);
  }

  @Post('bulk/send')
  confirmBulkSend(
    @Body() params: BulkMailDto,
    @Req() req: Request & { user: User },
  ) {
    return this.mailService.bulkMailSend(params, req.user);
  }
}
