import { Injectable } from '@nestjs/common';
import { EmailPartialsRepository } from '../repositories/email-partials.repository';
import { UpdateEmailPartialDto } from '../dto/update-email-partial.dto';

@Injectable()
export class EmailPartialsService {
  constructor(private repository: EmailPartialsRepository) { }

  findAll() {
    return this.repository.findAll()
  }

  update(id: string, payload: UpdateEmailPartialDto) {
    return this.repository.update(id, payload)
  }
}
