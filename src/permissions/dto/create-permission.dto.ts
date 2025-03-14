import { OmitType } from '@nestjs/swagger';
import { Permission } from '../models/permission.model';

export class CreatePermissionDto extends OmitType(Permission, ['id']) {}
