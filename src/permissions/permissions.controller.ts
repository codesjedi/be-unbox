import { Controller, Get } from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { Permissions } from 'src/auth/types/permissions.enum';
import { Permission } from './models/permission.model';

@ApiTags('Permissions')
@Controller('permissions')
@ApiBearerAuth('access-token')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get()
  @ApiOkResponse({ type: [Permission] })
  @RequirePermissions(Permissions.GET_PERMISSIONS)
  findAll() {
    return this.permissionsService.findAll();
  }
}
