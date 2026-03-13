import { BadRequestException } from '@nestjs/common';
import { ReferralsRepository } from './referrals.repository';

describe('ReferralsRepository', () => {
  function createRepository() {
    const prisma = {
      referral: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      user: {
        findMany: jest.fn(),
        count: jest.fn(),
      },
      sale: {
        count: jest.fn(),
      },
      commissionLiquidation: {
        count: jest.fn(),
      },
    };

    return {
      prisma,
      repository: new ReferralsRepository(prisma as any),
    };
  }

  it('lists referrals with pagination, search and sorting', async () => {
    const { prisma, repository } = createRepository();
    prisma.referral.findMany.mockResolvedValue([
      {
        id: 'ref-1',
        name: 'Expo 2026',
        commissionPerKg: 1.5,
        _count: { users: 3 },
      },
    ]);

    prisma.referral.count.mockResolvedValue(1);

    const result = await repository.findAll({
      page: 2,
      limit: 5,
      search: 'expo',
      sortBy: 'usersCount',
      sortOrder: 'desc',
    });

    expect(prisma.referral.findMany).toHaveBeenCalledWith({
      skip: 5,
      take: 5,
      include: {
        _count: {
          select: { users: true },
        },
      },
      where: {
        OR: [{ name: { contains: 'expo', mode: 'insensitive' } }],
      },
      orderBy: [{ users: { _count: 'desc' } }],
      omit: undefined,
      select: undefined,
    });
    expect(prisma.referral.count).toHaveBeenCalledWith({
      where: {
        OR: [{ name: { contains: 'expo', mode: 'insensitive' } }],
      },
    });
    expect(result).toMatchObject({
      data: [
        {
          id: 'ref-1',
          usersCount: 3,
        },
      ],
      total: 1,
      page: 2,
      limit: 5,
      totalPages: 1,
    });
  });

  it('lists public referrals without linked user metadata', async () => {
    const { prisma, repository } = createRepository();
    prisma.referral.findMany.mockResolvedValue([
      {
        id: 'ref-1',
        name: 'Expo 2026',
        commissionPerKg: 1.5,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const result = await repository.findPublicAll();

    expect(prisma.referral.findMany).toHaveBeenCalledWith({
      select: {
        id: true,
        name: true,
        commissionPerKg: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ name: 'asc' }],
    });
    expect(result).toHaveLength(1);
    expect(result[0]).not.toHaveProperty('linkedUser');
    expect(result[0]).not.toHaveProperty('usersCount');
  });

  it('creates a referral without linked user metadata', async () => {
    const { prisma, repository } = createRepository();
    prisma.referral.create.mockResolvedValue({
      id: 'ref-1',
      name: 'Expo 2026',
      commissionPerKg: 1.5,
      _count: { users: 0 },
    });

    const result = await repository.create({
      name: 'Expo 2026',
      commissionPerKg: 1.5,
    });

    expect(prisma.referral.create).toHaveBeenCalledWith({
      data: {
        name: 'Expo 2026',
        commissionPerKg: 1.5,
      },
      include: {
        _count: {
          select: { users: true },
        },
      },
    });
    expect(result).toMatchObject({
      usersCount: 0,
    });
  });

  it('updates a referral without linked user handling', async () => {
    const { prisma, repository } = createRepository();
    prisma.referral.findUnique
      .mockResolvedValueOnce({
        id: 'ref-1',
        name: 'Expo 2026',
        commissionPerKg: 1.5,
        _count: { users: 2 },
      })
      .mockResolvedValueOnce({
        id: 'ref-1',
        name: 'Expo 2026',
        commissionPerKg: 1.5,
        _count: { users: 2 },
      });
    prisma.referral.update.mockResolvedValue({
      id: 'ref-1',
      name: 'Expo 2026',
      commissionPerKg: 2,
      _count: { users: 2 },
    });

    const result = await repository.update('ref-1', {
      commissionPerKg: 2,
    });

    expect(prisma.referral.update).toHaveBeenCalledWith({
      where: { id: 'ref-1' },
      data: {
        commissionPerKg: 2,
      },
      include: {
        _count: {
          select: { users: true },
        },
      },
    });
    expect(result).toMatchObject({
      commissionPerKg: 2,
      usersCount: 2,
    });
  });

  it('returns paginated users associated to a referral', async () => {
    const { prisma, repository } = createRepository();
    prisma.referral.findUnique.mockResolvedValue({
      id: 'ref-1',
      name: 'Expo 2026',
      commissionPerKg: 1.5,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    prisma.user.findMany.mockResolvedValue([
      {
        id: 'user-1',
        code: 'UB100',
        fullName: 'Ana Gomez',
        email: 'ana@example.com',
        phone: '555',
        active: true,
      },
    ]);
    prisma.user.count.mockResolvedValue(1);

    const result = await repository.findUsers('ref-1', {
      page: 2,
      limit: 1,
      search: 'Ana',
    });

    expect(prisma.user.findMany).toHaveBeenCalledWith({
      skip: 1,
      take: 1,
      orderBy: [{ createdAt: 'desc' }],
      where: {
        referralId: 'ref-1',
        OR: [
          { fullName: { contains: 'Ana', mode: 'insensitive' } },
          { code: { contains: 'Ana', mode: 'insensitive' } },
          { email: { contains: 'Ana', mode: 'insensitive' } },
        ],
      },
      omit: {
        password: true,
        refreshToken: true,
        resetPasswordToken: true,
        resetPasswordExpires: true,
      },
      select: undefined,
      include: undefined,
    });
    expect(result).toEqual({
      data: [
        {
          id: 'user-1',
          code: 'UB100',
          fullName: 'Ana Gomez',
          email: 'ana@example.com',
          phone: '555',
          active: true,
        },
      ],
      total: 1,
      page: 2,
      limit: 1,
      totalPages: 1,
    });
  });

  it('blocks deletion when the referral has associated users', async () => {
    const { prisma, repository } = createRepository();
    prisma.referral.findUnique.mockResolvedValue({
      id: 'ref-1',
      name: 'Expo 2026',
      commissionPerKg: 1.5,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    prisma.user.count.mockResolvedValue(2);
    prisma.sale.count.mockResolvedValue(0);
    prisma.commissionLiquidation.count.mockResolvedValue(0);

    await expect(repository.remove('ref-1')).rejects.toThrow(
      new BadRequestException(
        'No se puede eliminar el referido porque tiene usuarios asociados.',
      ),
    );
    expect(prisma.referral.delete).not.toHaveBeenCalled();
  });

  it('blocks deletion when the referral has commissions history', async () => {
    const { prisma, repository } = createRepository();
    prisma.referral.findUnique.mockResolvedValue({
      id: 'ref-1',
      name: 'Expo 2026',
      commissionPerKg: 1.5,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    prisma.user.count.mockResolvedValue(0);
    prisma.sale.count.mockResolvedValue(1);
    prisma.commissionLiquidation.count.mockResolvedValue(0);

    await expect(repository.remove('ref-1')).rejects.toThrow(
      new BadRequestException(
        'No se puede eliminar el referido porque tiene historial de comisiones o liquidaciones.',
      ),
    );
    expect(prisma.referral.delete).not.toHaveBeenCalled();
  });
});
