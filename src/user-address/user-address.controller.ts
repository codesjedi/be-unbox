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
import { UserAddressService } from './user-address.service';
import { CreateUserAddressDto } from './dto/create-user-address.dto';
import { UpdateUserAddressDto } from './dto/update-user-address.dto';
import { ApiBearerAuth, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserAddress } from './model/user-address.model';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';

@Controller('user/address')
@ApiTags('User Address')
@ApiBearerAuth('access-token')
export class UserAddressController {
  constructor(private readonly userAddressService: UserAddressService) {}

  @Post()
  @RequirePermissions(P.USER_ADDRESS_CREATE)
  @ApiResponse({ status: 201, type: UserAddress })
  create(@Body() payload: CreateUserAddressDto) {
    return this.userAddressService.create(payload);
  }

  @Get()
  @RequirePermissions(P.USER_ADDRESS_GET)
  @ApiQuery({
    name: 'userId',
    required: false,
    type: String,
  })
  @ApiResponse({ status: 200, type: [UserAddress] })
  findAll(@Query('userId') userId: string) {
    return this.userAddressService.findAll(userId);
  }

  @Get(':id')
  @RequirePermissions(P.USER_ADDRESS_GET)
  @ApiResponse({ status: 200, type: UserAddress })
  findOne(@Param('id') id: string) {
    return this.userAddressService.findOne(id);
  }

  @Put(':id')
  @RequirePermissions(P.USER_ADDRESS_UPDATE)
  @ApiResponse({ status: 200, type: UserAddress })
  update(@Param('id') id: string, @Body() payload: UpdateUserAddressDto) {
    return this.userAddressService.update(id, payload);
  }

  @Delete(':id')
  @RequirePermissions(P.USER_ADDRESS_DELETE)
  remove(@Param('id') id: string) {
    return this.userAddressService.remove(id);
  }
}
