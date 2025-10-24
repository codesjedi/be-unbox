import { Module } from '@nestjs/common';
import { EmailTemplatesService } from './services/email-templates.service';
import { EmailTemplatesController } from './controllers/email-templates.controller';
import { EmailTemplatesRepository } from './repositories/email-templates.repository';

import { EmailPartialsController } from './controllers/email-partials.controller';
import { EmailPartialsRepository } from './repositories/email-partials.repository';
import { EmailPartialsService } from './services/email-partials.service';

@Module({
  controllers: [EmailTemplatesController, EmailPartialsController],
  providers: [EmailTemplatesService, EmailTemplatesRepository, EmailPartialsRepository, EmailPartialsService],
})
export class EmailTemplatesModule {}
