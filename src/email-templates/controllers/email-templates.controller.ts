import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
} from '@nestjs/common';
import { EmailTemplatesService } from '../services/email-templates.service';
import { CreateEmailTemplateDto } from '../dto/create-email-template.dto';
import { UpdateEmailTemplateDto } from '../dto/update-email-template.dto';
import { EmailTemplateListDto } from '../dto/email-template-list.dto';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { Permissions } from 'src/auth/types/permissions.enum';

@Controller('email-templates')
export class EmailTemplatesController {
  constructor(private readonly emailTemplatesService: EmailTemplatesService) {}

  @Post()
  @RequirePermissions(Permissions.EMAIL_TEMPLATE_MANAGE)
  create(@Body() payload: CreateEmailTemplateDto) {
    return this.emailTemplatesService.create(payload);
  }

  @Get()
  @RequirePermissions(Permissions.EMAIL_TEMPLATE_MANAGE)
  findAll(@Query() params: EmailTemplateListDto) {
    return this.emailTemplatesService.findAll(params);
  }

  @Get(':id')
  @RequirePermissions(Permissions.EMAIL_TEMPLATE_MANAGE)
  async findOne(@Param('id') id: string) {
    const template = await this.emailTemplatesService.findOne(id);
    return template;
  }

  @Patch(':id')
  @RequirePermissions(Permissions.EMAIL_TEMPLATE_MANAGE)
  update(@Param('id') id: string, @Body() payload: UpdateEmailTemplateDto) {
    return this.emailTemplatesService.update(id, payload);
  }
}
