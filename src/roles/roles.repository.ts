import { Injectable } from '@nestjs/common';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { PrismaService } from '@db/prisma/prisma.service';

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

  async findAll() {
    const roles = await this.prisma.role.findMany({
      include: {
        rolePermissions: {
          select: {
            permission: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    return roles.map((role) => {
      const mapped = {
        ...role,
        rolePermissions: undefined,
        permissions: role.rolePermissions.map((rp) => rp.permission.name),
      };

      return mapped;
    });
  }

  async findOne(id: string) {
    const role = await this.prisma.role.findFirst({
      where: { id },
      include: {
        rolePermissions: {
          select: {
            permission: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    return {
      ...role,
      rolePermissions: undefined,
      permissions: role.rolePermissions.map((rp) => rp.permission.name),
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
