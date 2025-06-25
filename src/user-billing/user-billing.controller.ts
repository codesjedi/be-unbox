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
import { ApiBearerAuth, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserBillingService } from './user-billing.service';
import { CreateUserBillingDto } from './dto/create-user-billing.dto';
import { UpdateUserBillingDto } from './dto/update-user-billing.dto';
import { UserBillingListDto } from './dto/user-billing-list.response.dto';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';

@Controller('user/billing')
@ApiTags('User Billing')
@ApiBearerAuth('access-token')
export class UserBillingController {
  constructor(private readonly userBillingService: UserBillingService) {}

  @Post()
  @RequirePermissions(P.USER_BILLING_CREATE)
  @ApiResponse({ status: 201, type: UserBillingListDto })
  create(@Body() createUserBillingDto: CreateUserBillingDto) {
    return this.userBillingService.create(createUserBillingDto);
  }

  @Get()
  @RequirePermissions(P.USER_BILLING_GET)
  @ApiQuery({ name: 'userId', type: String, required: false })
  @ApiResponse({ status: 200, type: [UserBillingListDto] })
  findAll(@Query('userId') userId?: string) {
    return this.userBillingService.findAll(userId);
  }

  @Get(':id')
  @RequirePermissions(P.USER_BILLING_GET)
  @ApiResponse({ status: 200, type: UserBillingListDto })
  findOne(@Param('id') id: string) {
    return this.userBillingService.findOne(id);
  }

  @Put(':id')
  @RequirePermissions(P.USER_BILLING_UPDATE)
  @ApiResponse({ status: 200, type: UserBillingListDto })
  update(
    @Param('id') id: string,
    @Body() updateUserBillingDto: UpdateUserBillingDto,
  ) {
    return this.userBillingService.update(id, updateUserBillingDto);
  }

  @Delete(':id')
  @RequirePermissions(P.USER_BILLING_DELETE)
  remove(@Param('id') id: string) {
    return this.userBillingService.remove(id);
  }
}
