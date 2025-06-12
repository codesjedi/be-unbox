import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
} from '@nestjs/common';
import { UserFeesService } from './user-fees.service';
import { CreateUserFeeDto } from './dto/create-user-fee.dto';
import { UpdateUserFeeDto } from './dto/update-user-fee.dto';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserFeeListDto } from './dto/user-fee-list.dto';
import { User } from '@prisma/client';
import { Request } from 'express';

@ApiTags('User Fees')
@Controller('user/fees')
@ApiBearerAuth('access-token')
export class UserFeesController {
  constructor(private readonly userFeesService: UserFeesService) {}

  @Post()
  @ApiResponse({ status: 200, type: UserFeeListDto })
  create(
    @Body() createUserFeeDto: CreateUserFeeDto,
    @Req() request: Request & { user: User },
  ) {
    return this.userFeesService.create(createUserFeeDto, request.user);
  }

  @Get()
  @ApiResponse({ status: 200, type: [UserFeeListDto] })
  findAll() {
    return this.userFeesService.findAll();
  }

  @Get(':id')
  @ApiResponse({ status: 200, type: UserFeeListDto })
  findOne(@Param('id') id: string) {
    return this.userFeesService.findOne(id);
  }

  @Patch(':id')
  @ApiResponse({ status: 200, type: UserFeeListDto })
  update(
    @Param('id') id: string,
    @Body() payload: UpdateUserFeeDto,
    @Req() user: User,
  ) {
    return this.userFeesService.update(id, payload);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.userFeesService.remove(id);
  }
}
