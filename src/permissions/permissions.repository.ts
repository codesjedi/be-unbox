import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class PermissionsRepository {
  constructor(private prisma: PrismaService) {}

  async findAll(roleId: string) {
    const role = await this.prisma.role.findUnique({
      where: { id: roleId },
    });

    if (!role) throw new NotFoundException('Role not found');

    const where: Prisma.PermissionWhereInput = {};

    if (!role.isAdmin) {
      where.rolePermissions = { some: { roleId } };
    }

    return this.prisma.permission.findMany({
      where,
    });
  }
}
