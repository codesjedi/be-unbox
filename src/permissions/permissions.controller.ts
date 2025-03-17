import { Controller, Get } from '@nestjs/common';
import { PermissionsService } from './permissions.service';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { Permission } from 'src/auth/types/permissions.enum';

@ApiTags('Permissions')
@Controller('permissions')
@ApiBearerAuth('access-token')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  @Get()
  @RequirePermissions(Permission.GET_PERMISSIONS)
  findAll() {
    return this.permissionsService.findAll();
  }
}
