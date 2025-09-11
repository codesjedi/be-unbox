import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { Role } from './model/role.model';
import { Permissions } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { GetRoleDto } from './dto/get-role.dto';
import { RoleListDto } from './dto/role-list.dto';

@ApiTags('Roles')
@Controller('roles')
@ApiBearerAuth('access-token')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @ApiResponse({ status: 201, type: Role })
  @RequirePermissions(Permissions.ROLE_CREATE)
  create(@Body() createRoleDto: CreateRoleDto) {
    return this.rolesService.create(createRoleDto);
  }

  @Get()
  @ApiOkResponse({ type: [GetRoleDto] })
  @RequirePermissions(Permissions.ROLE_GET)
  findAll(@Query() params: RoleListDto) {
    return this.rolesService.findAll(params);
  }

  @Get(':id')
  @ApiOkResponse({ type: GetRoleDto })
  @RequirePermissions(Permissions.ROLE_GET)
  findOne(@Param('id') id: string) {
    return this.rolesService.findOne(id);
  }

  @Put(':id')
  @ApiOkResponse({ type: Role })
  @RequirePermissions(Permissions.ROLE_UPDATE)
  update(@Param('id') id: string, @Body() updateRoleDto: UpdateRoleDto) {
    return this.rolesService.update(id, updateRoleDto);
  }

  @Delete(':id')
  @RequirePermissions(Permissions.ROLE_DELETE)
  remove(@Param('id') id: string) {
    return this.rolesService.remove(id);
  }
}
