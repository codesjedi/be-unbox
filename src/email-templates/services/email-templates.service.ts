import { Injectable } from '@nestjs/common';
import { CreateEmailTemplateDto } from '../dto/create-email-template.dto';
import { UpdateEmailTemplateDto } from '../dto/update-email-template.dto';

import { EmailTemplatesRepository } from '../repositories/email-templates.repository';
import { EmailTemplateListDto } from '../dto/email-template-list.dto';

@Injectable()
export class EmailTemplatesService {
  constructor(private repository: EmailTemplatesRepository) { }

  create(payload: CreateEmailTemplateDto) {
    return this.repository.create(payload)
  }

  findAll(params: EmailTemplateListDto) {
    return this.repository.findAll(params)
  }

  findOne(id: string) {
    return this.repository.findOne(id)
  }

  update(id: string, payload: UpdateEmailTemplateDto) {
    return this.repository.update(id, payload)
  }
}
