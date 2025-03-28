import { Injectable } from '@nestjs/common';
import { PermissionsRepository } from './permissions.repository';

@Injectable()
export class PermissionsService {
  constructor(private permissionsRepository: PermissionsRepository) {}

  findAll(roleId: string) {
    return this.permissionsRepository.findAll(roleId);
  }
}
