import { Injectable } from '@nestjs/common';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { PrismaService } from '@db/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { paginate } from '@common/utils/pagination.util';
import { RoleListDto } from './dto/role-list.dto';

@Injectable()
export class RolesRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateRoleDto) {
    const { permissions } = { ...data };
    delete data.permissions;

    const role = await this.prisma.role.create({
      data: data,
    });

    await this.linkPermissions(role.id, permissions);
    return role;
  }

  async findAll(params: RoleListDto) {
    const where: Prisma.RoleWhereInput = {};
    const include: Prisma.RoleInclude = {
      _count: {
        select: { users: true, rolePermissions: true },
      },
    };

    if (params.search) {
      where.name = { contains: params.search, mode: 'insensitive' };
    }

    return paginate({
      model: this.prisma.role,
      where,
      include,
      omit: { isAdmin: true },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const role = await this.prisma.role.findFirst({
      where: { id },
      omit: { isAdmin: true },
      include: {
        rolePermissions: {
          select: {
            permission: {
              select: {
                id: true,
              },
            },
          },
        },
      },
    });

    return {
      ...role,
      rolePermissions: undefined,
      permissions: role.rolePermissions.map((rp) => rp.permission.id),
    };
  }

  private linkPermissions(roleId: string, permissions: string[]) {
    return this.prisma.rolePermission.createMany({
      data: permissions.map((permissionId) => ({
        roleId,
        permissionId,
      })),
    });
  }

  async update(roleId: string, data: UpdateRoleDto) {
    const { permissions } = { ...data };
    delete data.permissions;

    return this.prisma.role.update({
      where: { id: roleId },
      data: {
        ...data,
        rolePermissions: {
          deleteMany: {
            permissionId: { notIn: permissions },
          },
          createMany: {
            data: permissions.map((permissionId) => ({ permissionId })),
            skipDuplicates: true,
          },
        },
      },
      include: {
        rolePermissions: true,
      },
    });
  }

  async remove(id: string) {
    return this.prisma.role.delete({
      where: { id },
    });
  }
}
