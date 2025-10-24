import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Req,
  Put,
  Query,
} from '@nestjs/common';
import { UserFeesService } from './user-fees.service';
import { CreateUserFeeDto } from './dto/create-user-fee.dto';
import { UpdateUserFeeDto } from './dto/update-user-fee.dto';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserFeeListDto, UserFeeListParams } from './dto/user-fee-list.dto';
import { User } from '@prisma/client';
import { Request } from 'express';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';

@ApiTags('User Fees')
@Controller('user/fees')
@ApiBearerAuth('access-token')
export class UserFeesController {
  constructor(private readonly userFeesService: UserFeesService) {}

  @Post()
  @RequirePermissions(P.USER_FEE_CREATE)
  @ApiResponse({ status: 200, type: UserFeeListDto })
  create(
    @Body() createUserFeeDto: CreateUserFeeDto,
    @Req() request: Request & { user: User },
  ) {
    return this.userFeesService.create(createUserFeeDto, request.user);
  }

  @Get()
  @RequirePermissions(P.USER_FEE_GET)
  @ApiResponse({ status: 200, type: [UserFeeListDto] })
  findAll(@Query() params: UserFeeListParams) {
    return this.userFeesService.findAll(params.userId);
  }

  @Get(':id')
  @RequirePermissions(P.USER_FEE_GET)
  @ApiResponse({ status: 200, type: UserFeeListDto })
  findOne(@Param('id') id: string) {
    return this.userFeesService.findOne(id);
  }

  @Put(':id')
  @RequirePermissions(P.USER_FEE_UPDATE)
  @ApiResponse({ status: 200, type: UserFeeListDto })
  update(@Param('id') id: string, @Body() payload: UpdateUserFeeDto) {
    return this.userFeesService.update(id, payload);
  }

  @Delete('user/:id')
  @RequirePermissions(P.USER_FEE_DELETE)
  removeUserfees(@Param('id') id: string) {
    return this.userFeesService.removeUserFees(id);
  }

  @Delete(':id')
  @RequirePermissions(P.USER_FEE_DELETE)
  remove(@Param('id') id: string) {
    return this.userFeesService.remove(id);
  }
}
