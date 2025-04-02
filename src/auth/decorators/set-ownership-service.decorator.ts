import { SetMetadata } from '@nestjs/common';

export const OWNERSHIP_FUNCTION_KEY = 'OWNERSHIP_FUNCTION';

export const SetOwnershipFunction = (fn: (id: string) => Promise<any>) =>
  SetMetadata(OWNERSHIP_FUNCTION_KEY, fn);
