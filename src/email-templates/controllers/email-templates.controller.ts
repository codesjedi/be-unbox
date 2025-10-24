import { Controller, Get, Post, Body, Patch, Param, Query } from '@nestjs/common';
import { EmailTemplatesService } from '../services/email-templates.service';
import { CreateEmailTemplateDto } from '../dto/create-email-template.dto';
import { UpdateEmailTemplateDto } from '../dto/update-email-template.dto';
import { EmailTemplateListDto } from '../dto/email-template-list.dto';

@Controller('email-templates')
export class EmailTemplatesController {
  constructor(private readonly emailTemplatesService: EmailTemplatesService) {}

  @Post()
  create(@Body() payload: CreateEmailTemplateDto) {
    return this.emailTemplatesService.create(payload);
  }

  @Get()
  findAll(
    @Query() params: EmailTemplateListDto
  ) {
    return this.emailTemplatesService.findAll(params);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const template = await this.emailTemplatesService.findOne(id);
    return template
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() payload: UpdateEmailTemplateDto) {
    return this.emailTemplatesService.update(id, payload);
  }
}
