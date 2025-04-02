import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { OWNERSHIP_FUNCTION_KEY } from '../decorators/set-ownership-service.decorator';

@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const resourceId = request.params.id;
    const user = request.user;

    const ownerFunction = this.reflector.get<(id: string) => Promise<any>>(
      OWNERSHIP_FUNCTION_KEY,
      context.getHandler(),
    );

    if (!ownerFunction) {
      throw new Error(
        'OwnershipGuard requires a service to be specified via @SetOwnershipService',
      );
    }

    const resource = await ownerFunction(resourceId);
    if (!resource) {
      throw new NotFoundException('Resource not found');
    }

    if (resource.userId !== user.id) {
      throw new ForbiddenException(
        'You are not authorized to access this resource',
      );
    }

    return true;
  }
}
