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

@Controller('user/billing')
@ApiTags('User Billing')
@ApiBearerAuth('access-token')
export class UserBillingController {
  constructor(private readonly userBillingService: UserBillingService) {}

  @Post()
  @ApiResponse({ status: 201, type: UserBillingListDto })
  create(@Body() createUserBillingDto: CreateUserBillingDto) {
    return this.userBillingService.create(createUserBillingDto);
  }

  @Get()
  @ApiQuery({ name: 'userId', type: String, required: false })
  @ApiResponse({ status: 200, type: [UserBillingListDto] })
  findAll(@Query('userId') userId?: string) {
    return this.userBillingService.findAll(userId);
  }

  @Get(':id')
  @ApiResponse({ status: 200, type: UserBillingListDto })
  findOne(@Param('id') id: string) {
    return this.userBillingService.findOne(id);
  }

  @Get()
  @Put(':id')
  @ApiResponse({ status: 200, type: UserBillingListDto })
  update(
    @Param('id') id: string,
    @Body() updateUserBillingDto: UpdateUserBillingDto,
  ) {
    return this.userBillingService.update(id, updateUserBillingDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.userBillingService.remove(id);
  }
}
