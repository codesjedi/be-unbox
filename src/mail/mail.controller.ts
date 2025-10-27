import { Body, Controller, Get, Post, Query, Req } from '@nestjs/common';
import { MailService } from './mail.service';
import { EmailMessageListDto } from './types/MailMessageListDto';
import { ApiBearerAuth } from '@nestjs/swagger';

import { Request } from 'express';
import { PackageStates, User } from '@prisma/client';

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

  @Get('bulk/preview')
  @RequirePermissions(Permissions.EMAIL_TEMPLATE_SEND)
  bulkMailPreview(@Query() queryParams: { status: PackageStates }) {
    return this.mailService.bulkMailPreview(queryParams.status);
  }

  @Post('bulk/send')
  @RequirePermissions(Permissions.EMAIL_TEMPLATE_SEND)
  confirmBulkSend(
    @Body() params: BulkMailDto,
    @Req() req: Request & { user: User },
  ) {
    return this.mailService.bulkMailSend(params, req.user);
  }
}
