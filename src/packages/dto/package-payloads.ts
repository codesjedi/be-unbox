import { Prisma } from '@prisma/client';

export type PackageWithRelations = Prisma.PackageGetPayload<{
  include: {
    salePackages: {
      include: {
        sale: true;
      };
    };
    user: {
      include: {
        fees: true;
      };
    };
    provider: true
  };
}>;
