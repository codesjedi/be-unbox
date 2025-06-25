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
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { UsersService } from './users.service';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';

// Types
import { Permissions } from 'src/auth/types/permissions.enum';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserListResponse } from './dto/user-list.response';
import { UserListDto } from './dto/user-list.dto';

@ApiTags('Users')
@Controller('users')
@ApiBearerAuth('access-token')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiCreatedResponse({ type: UserListResponse })
  @RequirePermissions(Permissions.USER_CREATE)
  create(@Body() payload: CreateUserDto) {
    return this.usersService.create(payload);
  }

  @Get()
  @ApiResponse({ status: 200, type: UserListResponse, isArray: true })
  @RequirePermissions(Permissions.USER_GET)
  findAll(@Query() params: UserListDto) {
    return this.usersService.findAll(params);
  }

  @Get(':id')
  @ApiResponse({ status: 200, type: UserListResponse })
  @RequirePermissions(Permissions.USER_GET)
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Put(':id')
  @ApiResponse({ status: 200, type: UserListResponse })
  @RequirePermissions(Permissions.USER_UPDATE)
  update(@Param('id') id: string, @Body() payload: UpdateUserDto) {
    return this.usersService.update(id, payload);
  }

  @Delete(':id')
  @RequirePermissions(Permissions.USER_DELETE)
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
