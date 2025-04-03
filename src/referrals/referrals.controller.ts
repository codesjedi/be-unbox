import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { ReferralsService } from './referrals.service';
import { CreateReferralDto } from './dto/create-referral.dto';
import { UpdateReferralDto } from './dto/update-referral.dto';

import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Referral } from './models/referral.model';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';

@Controller('referrals')
@ApiTags('Referrals')
export class ReferralsController {
  constructor(private readonly referralsService: ReferralsService) {}

  @Post()
  @ApiResponse({ status: 201, type: Referral })
  @ApiBearerAuth('access-token')
  create(@Body() payload: CreateReferralDto) {
    return this.referralsService.create(payload);
  }

  @Get()
  @IsPublicApi()
  @ApiResponse({ status: 200, type: [Referral] })
  findAll() {
    return this.referralsService.findAll();
  }

  @Get(':id')
  @ApiResponse({ status: 200, type: Referral })
  findOne(@Param('id') id: string) {
    return this.referralsService.findOne(id);
  }

  @Patch(':id')
  @ApiResponse({ status: 200, type: Referral })
  @ApiBearerAuth('access-token')
  update(@Param('id') id: string, @Body() payload: UpdateReferralDto) {
    return this.referralsService.update(id, payload);
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  remove(@Param('id') id: string) {
    return this.referralsService.remove(id);
  }
}
