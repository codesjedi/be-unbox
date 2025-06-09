import { Prisma } from '@prisma/client';

interface PaginateOptions<T> {
  model: {
    findMany: (
      args: Prisma.SelectSubset<any, Prisma.Enumerable<any>>,
    ) => Promise<T[]>;
    count: (
      args?: Prisma.SelectSubset<any, Prisma.Enumerable<any>>,
    ) => Promise<number>;
  };
  page?: number;
  limit?: number;
  orderBy?: Prisma.Enumerable<any>;
  where?: Prisma.Enumerable<any>;
  omit?: Prisma.Enumerable<any>;
  select?: Prisma.Enumerable<any>;
  include?: Prisma.Enumerable<any>;
}

export async function paginate<T>({
  model,
  page = 1,
  limit = 10,
  orderBy,
  where,
  omit,
  select,
  include,
}: PaginateOptions<T>) {
  page = Number(page);
  limit = Number(limit);

  const skip = (page - 1) * limit;

  const [data, total] = await Promise.all([
    model.findMany({
      skip,
      take: limit,
      orderBy,
      where,
      omit,
      select,
      include,
    }),
    model.count({ where }),
  ]);

  return {
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}
