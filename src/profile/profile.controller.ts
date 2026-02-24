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
import { ProfileBillingService } from './services/profile-billing.service';
import { ProfileAddressesService } from './services/profile-addresses.service';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserBillingListDto } from 'src/user-billing/dto/user-billing-list.response.dto';
import {
  CreateBillingFromProfileDto,
  UpdateBillingFromProfileDto,
} from './dto/billing.types';

import { OwnershipGuard } from 'src/auth/guard/owner-access.guard';
import { SetOwnershipFunction } from 'src/auth/decorators/set-ownership-service.decorator';
import { findBillingById } from './owner-access/billing-owner.lib';
import { UserAddressListDto } from 'src/user-address/dto/user-address-list.dto';
import {
  CreateAddressFromProfile,
  UpdateAddressFromProfileDto,
} from './dto/address.types';
import { findUserAddressById } from './owner-access/address-owner.';
import { User } from '@prisma/client';
import { UserCityService } from './services/user-city.service';
import { ProfileAutoDeliveryService } from './services/profile-auto-delivery.service';
import {
  AutoDeliverySettingsDto,
  AutoDeliverySettingsResponseDto,
} from './dto/auto-delivery.types';

@Controller('profile')
@ApiTags('Profile')
@ApiBearerAuth('access-token')
export class ProfileController {
  constructor(
    private billingService: ProfileBillingService,
    private addressesService: ProfileAddressesService,
    private userCityService: UserCityService,
    private profileAutoDeliveryService: ProfileAutoDeliveryService,
  ) {}

  // -------------- Billing ----------------

  @Post('billing')
  @ApiResponse({ status: 201, type: UserBillingListDto })
  createUserBilling(
    @Req() req: Request & { user: User },
    @Body() createProfileDto: CreateBillingFromProfileDto,
  ) {
    return this.billingService.createBilling(createProfileDto, req.user.id);
  }

  @Get('billing')
  @ApiResponse({ status: 200, type: [UserBillingListDto] })
  getUserBillings(@Req() req: Request & { user: User }) {
    return this.billingService.getUserBillings(req.user.id);
  }

  @Get('billing/:id')
  @UseGuards(OwnershipGuard)
  @SetOwnershipFunction(findBillingById)
  @ApiResponse({ status: 200, type: UserBillingListDto })
  getUserBillingById(@Param('id') id: string) {
    return this.billingService.getUserBillingById(id);
  }

  @Put('billing/:id')
  @UseGuards(OwnershipGuard)
  @SetOwnershipFunction(findBillingById)
  @ApiResponse({ status: 200, type: UserBillingListDto })
  updateUserBilling(
    @Param('id') id: string,
    @Body() updateProfileDto: UpdateBillingFromProfileDto,
  ) {
    return this.billingService.updateBilling(id, updateProfileDto);
  }

  @Delete('billing/:id')
  @UseGuards(OwnershipGuard)
  @SetOwnershipFunction(findBillingById)
  removeUserBilling(@Param('id') id: string) {
    return this.billingService.removeUserBilling(id);
  }

  // -------------- Addresses ----------------

  @Get('addresses')
  @ApiResponse({ status: 200, type: [UserAddressListDto] })
  getUserAddresses(@Req() req: Request & { user: User }) {
    return this.addressesService.get(req.user.id);
  }

  @Get('addresses/:id')
  @UseGuards(OwnershipGuard)
  @SetOwnershipFunction(findUserAddressById)
  @ApiResponse({ status: 200, type: UserAddressListDto })
  getAddressById(@Param('id') id: string) {
    return this.addressesService.getById(id);
  }

  @Post('addresses')
  @ApiResponse({ status: 201, type: UserAddressListDto })
  createUserAddress(
    @Req() req: Request & { user: User },
    @Body() payload: CreateAddressFromProfile,
  ) {
    return this.addressesService.create(payload, req.user.id);
  }

  @Put('addresses/:id')
  @UseGuards(OwnershipGuard)
  @SetOwnershipFunction(findUserAddressById)
  @ApiResponse({ status: 200, type: UserAddressListDto })
  updateUserAddress(
    @Param('id') id: string,
    @Body() updateProfileDto: UpdateAddressFromProfileDto,
  ) {
    return this.addressesService.update(id, updateProfileDto);
  }

  @Delete('addresses/:id')
  @UseGuards(OwnershipGuard)
  @SetOwnershipFunction(findUserAddressById)
  removeUserAddress(@Param('id') id: string) {
    return this.addressesService.remove(id);
  }

  // -------------- City ----------------
  @Put('city')
  @ApiResponse({ status: 200, type: UserAddressListDto })
  updateUserCity(
    @Body() updateCityDto: { cityId: string },
    @Req() req: Request & { user: User },
  ) {
    return this.userCityService.updateUserCity(req.user, updateCityDto.cityId);
  }

  // -------------- Auto Delivery ----------------
  @Get('auto-delivery')
  @ApiResponse({ status: 200, type: AutoDeliverySettingsResponseDto })
  getAutoDeliverySettings(@Req() req: Request & { user: User }) {
    return this.profileAutoDeliveryService.get(req.user);
  }

  @Put('auto-delivery')
  @ApiResponse({ status: 200, type: AutoDeliverySettingsResponseDto })
  updateAutoDeliverySettings(
    @Body() payload: AutoDeliverySettingsDto,
    @Req() req: Request & { user: User },
  ) {
    return this.profileAutoDeliveryService.update(req.user, payload);
  }
}
