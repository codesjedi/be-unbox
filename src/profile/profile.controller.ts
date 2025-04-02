import { Controller, Get, Post, Body, Req } from '@nestjs/common';
import { ProfileService } from './profile.service';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserBillingListDto } from 'src/user-billing/dto/user-billing-list.response.dto';
import { CreateBillingFromProfileDto } from './dto/billing.types';

@Controller('profile')
@ApiTags('Profile')
@ApiBearerAuth('access-token')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Post('billing')
  @ApiResponse({ status: 201, type: UserBillingListDto })
  createUserBilling(
    @Req() req: any,
    @Body() createProfileDto: CreateBillingFromProfileDto,
  ) {
    return this.profileService.createBilling(createProfileDto, req.user.id);
  }

  @Get('billing')
  @ApiResponse({ status: 200, type: [UserBillingListDto] })
  getUserBillings(@Req() req: any) {
    return this.profileService.getUserBillings(req.user.id);
  }
}
