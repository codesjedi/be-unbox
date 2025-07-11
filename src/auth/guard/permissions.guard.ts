import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { PrismaService } from '@db/prisma/prisma.service';
import { PERMISSIONS_KEY } from '../decorators/require-permission.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.get<string[]>(
      PERMISSIONS_KEY,
      context.getHandler(),
    );

    if (!requiredPermissions || !requiredPermissions.length) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) throw new UnauthorizedException('User data is missing');

    const userPermissions = await this.prisma.rolePermission.findMany({
      where: { roleId: user.roleId },
      select: { permission: { select: { name: true } } },
    });

    const grantedPermissions: string[] = userPermissions.map(
      ({ permission }) => permission.name,
    );

    const canAccess = requiredPermissions.every((permission) =>
      grantedPermissions.includes(permission),
    );

    if (!canAccess)
      throw new ForbiddenException('Does not have enough permissions');

    return true;
  }
}
