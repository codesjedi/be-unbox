import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  Put,
  UseGuards,
  Delete,
  Param,
} from '@nestjs/common';
import { ProfileBillingService } from './profile.service';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserBillingListDto } from 'src/user-billing/dto/user-billing-list.response.dto';
import {
  CreateBillingFromProfileDto,
  UpdateBillingFromProfileDto,
} from './dto/billing.types';

import { OwnershipGuard } from 'src/auth/guard/owner-access.guard';
import { SetOwnershipFunction } from 'src/auth/decorators/set-ownership-service.decorator';
import { findBillingById } from './owner-access/billing-owner.lib';

@Controller('profile')
@ApiTags('Profile')
@ApiBearerAuth('access-token')
export class ProfileController {
  constructor(private readonly billingService: ProfileBillingService) {}

  @Post('billing')
  @ApiResponse({ status: 201, type: UserBillingListDto })
  createUserBilling(
    @Req() req: any,
    @Body() createProfileDto: CreateBillingFromProfileDto,
  ) {
    return this.billingService.createBilling(createProfileDto, req.user.id);
  }

  @Get('billing')
  @ApiResponse({ status: 200, type: [UserBillingListDto] })
  getUserBillings(@Req() req: any) {
    return this.billingService.getUserBillings(req.user.id);
  }

  @Put('billing/:id')
  @ApiResponse({ status: 200, type: UserBillingListDto })
  @SetOwnershipFunction(findBillingById)
  @UseGuards(OwnershipGuard)
  updateUserBilling(
    @Param('id') id: string,
    @Body() updateProfileDto: UpdateBillingFromProfileDto,
  ) {
    this.billingService.updateBilling(id, updateProfileDto);
  }

  @Delete('billing/:id')
  @UseGuards(OwnershipGuard)
  @SetOwnershipFunction(findBillingById)
  removeUserBilling(@Param('id') id: string) {
    return this.billingService.removeUserBilling(id);
  }
}
