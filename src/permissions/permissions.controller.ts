import { Controller, Get, Req } from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Permission } from './models/permission.model';
import { User } from 'src/users/model/user.model';

@ApiTags('Permissions')
@Controller('permissions')
@ApiBearerAuth('access-token')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get()
  @ApiOkResponse({ type: [Permission] })
  findAll(@Req() request) {
    const user = request.user as User;
    return this.permissionsService.findAll(user.roleId);
  }
}
