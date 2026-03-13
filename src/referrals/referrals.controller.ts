import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  Query,
} from '@nestjs/common';
import { ReferralsService } from './referrals.service';
import { CreateReferralDto } from './dto/create-referral.dto';
import { UpdateReferralDto } from './dto/update-referral.dto';

import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Referral } from './models/referral.model';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';
import { ReferralUsersListDto } from './dto/referral-users-list.dto';
import { ReferralListDto } from './dto/referral-list.dto';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';

@Controller('referrals')
@ApiTags('Referrals')
export class ReferralsController {
  constructor(private readonly referralsService: ReferralsService) {}

  @Post()
  @RequirePermissions(P.REFERRAL_CREATE)
  @ApiResponse({ status: 201, type: Referral })
  @ApiBearerAuth('access-token')
  create(@Body() payload: CreateReferralDto) {
    return this.referralsService.create(payload);
  }

  @Get()
  @IsPublicApi()
  @ApiResponse({ status: 200, type: [Referral] })
  findAll() {
    return this.referralsService.findPublicAll();
  }

  @Get('admin')
  @RequirePermissions(P.REFERRAL_UPDATE)
  @ApiResponse({ status: 200, type: [Referral] })
  @ApiBearerAuth('access-token')
  findAllForAdmin(@Query() params: ReferralListDto) {
    return this.referralsService.findAll(params);
  }

  @Get(':id/users')
  @ApiBearerAuth('access-token')
  findUsers(@Param('id') id: string, @Query() params: ReferralUsersListDto) {
    return this.referralsService.findUsers(id, params);
  }

  @Get(':id')
  @ApiResponse({ status: 200, type: Referral })
  findOne(@Param('id') id: string) {
    return this.referralsService.findOne(id);
  }

  @Put(':id')
  @RequirePermissions(P.REFERRAL_UPDATE)
  @ApiResponse({ status: 200, type: Referral })
  @ApiBearerAuth('access-token')
  update(@Param('id') id: string, @Body() payload: UpdateReferralDto) {
    return this.referralsService.update(id, payload);
  }

  @Delete(':id')
  @RequirePermissions(P.REFERRAL_DELETE)
  @ApiBearerAuth('access-token')
  remove(@Param('id') id: string) {
    return this.referralsService.remove(id);
  }
}
