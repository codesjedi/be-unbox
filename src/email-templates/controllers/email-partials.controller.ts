import { Controller, Get, Body, Param, Put } from '@nestjs/common';
import { EmailPartialsService } from '../services/email-partials.service';
import { UpdateEmailPartialDto } from '../dto/update-email-partial.dto';

@Controller('email-partials')
export class EmailPartialsController {
  constructor(private readonly emailPartialsService: EmailPartialsService) { }

  @Get()
  findAll() {
    return this.emailPartialsService.findAll();
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() payload: UpdateEmailPartialDto) {
    return this.emailPartialsService.update(id, payload);
  }
}
