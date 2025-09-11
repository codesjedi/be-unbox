import { Injectable } from '@nestjs/common';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RolesRepository } from './roles.repository';

import { RoleListDto } from './dto/role-list.dto';
import { PaginatedResponse } from '@common/dtos/paginated.response';
import { Role } from './model/role.model';

@Injectable()
export class RolesService {
  constructor(private rolesRepository: RolesRepository) {}

  create(createRoleDto: CreateRoleDto) {
    return this.rolesRepository.create(createRoleDto);
  }

  async findAll(
    params: RoleListDto,
  ): Promise<PaginatedResponse<Omit<Role, 'rolePermissions'>>> {
    return this.rolesRepository.findAll(params);
  }

  findOne(id: string) {
    return this.rolesRepository.findOne(id);
  }

  update(id: string, updateRoleDto: UpdateRoleDto) {
    return this.rolesRepository.update(id, updateRoleDto);
  }

  remove(id: string) {
    return this.rolesRepository.remove(id);
  }
}
