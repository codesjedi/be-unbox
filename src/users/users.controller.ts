import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  Req,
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
import { User } from './model/user.model';
import { Permission } from 'src/auth/types/permissions.enum';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserListDto } from './dto/user-list.dto';

@ApiTags('Users')
@Controller('users')
@ApiBearerAuth('access-token')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiCreatedResponse({ type: User })
  @RequirePermissions(Permission.CREATE_USER)
  create(@Body() payload: CreateUserDto) {
    return this.usersService.create(payload);
  }

  @Get()
  @ApiResponse({ type: UserListDto, isArray: true })
  @RequirePermissions(Permission.GET_USERS)
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  @ApiResponse({ type: UserListDto })
  @RequirePermissions(Permission.GET_USERS)
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Put(':id')
  @ApiResponse({ status: 200, type: User })
  @RequirePermissions(Permission.UPDATE_USER)
  update(@Param('id') id: string, @Body() payload: UpdateUserDto) {
    return this.usersService.update(id, payload);
  }

  @Delete(':id')
  @RequirePermissions(Permission.DELETE_USER)
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
