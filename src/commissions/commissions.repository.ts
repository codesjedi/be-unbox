import { PrismaService } from '@db/prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CommissionLiquidationStatus,
  CommissionCurrency,
  Prisma,
  ReferralCommissionState,
  User,
} from '@prisma/client';
import { CommissionsListDto } from './dto/commissions-list.dto';
import { RatesListDto } from './dto/rates-list.dto';
import { CreateRateDto } from './dto/create-rate.dto';
import { UpdateRateDto } from './dto/update-rate.dto';

@Injectable()
export class CommissionsRepository {
  constructor(private prisma: PrismaService) {}

  private normalizeMonthStart(input: string | Date) {
    const raw =
      typeof input === 'string' && /^\d{4}-\d{2}$/.test(input)
        ? new Date(`${input}-01T00:00:00.000Z`)
        : new Date(input);

    if (Number.isNaN(raw.getTime())) {
      throw new BadRequestException('Invalid month/date format');
    }

    return new Date(Date.UTC(raw.getUTCFullYear(), raw.getUTCMonth(), 1));
  }

  private monthRange(input: string | Date) {
    const start = this.normalizeMonthStart(input);
    const end = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1),
    );
    return { start, end };
  }

  async resolveRate(referralId: string, at: Date) {
    return this.prisma.referralCommissionRate.findFirst({
      where: {
        referralId,
        validFrom: { lte: at },
        validTo: { gte: at },
      },
      orderBy: [{ validFrom: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findAll(params: CommissionsListDto) {
    const where: Prisma.SaleWhereInput = {
      commissionReferralId: { not: null },
      commissionState: { not: ReferralCommissionState.NOT_APPLICABLE },
    };

    if (params.referralId) where.commissionReferralId = params.referralId;
    if (params.sellerId) where.createdBy = params.sellerId;

    if (params.fromMonth || params.toMonth) {
      const from = params.fromMonth
        ? this.monthRange(params.fromMonth).start
        : undefined;
      const to = params.toMonth ? this.monthRange(params.toMonth).end : undefined;

      where.createdAt = {
        ...(from ? { gte: from } : {}),
        ...(to ? { lt: to } : {}),
      };
    }

    const sales = await this.prisma.sale.findMany({
      where,
      include: {
        user: {
          select: { id: true, fullName: true, code: true },
        },
        createdByUser: {
          select: { id: true, fullName: true },
        },
        commissionReferral: {
          select: { id: true, name: true },
        },
        commissionLiquidationSale: {
          include: {
            liquidation: {
              select: {
                id: true,
                status: true,
                paidAt: true,
                month: true,
              },
            },
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    const grouped = new Map<string, any>();

    for (const sale of sales) {
      if (!sale.commissionReferral) continue;
      const month = this.normalizeMonthStart(sale.createdAt).toISOString();
      const key = `${month}:${sale.commissionReferral.id}`;

      if (!grouped.has(key)) {
        grouped.set(key, {
          month,
          referral: sale.commissionReferral,
          sellers: new Map<string, string>(),
          salesCount: 0,
          totalKg: 0,
          totalCommission: 0,
          clientIds: new Set<string>(),
          liquidationId: sale.commissionLiquidationSale?.liquidation.id || null,
          status:
            sale.commissionLiquidationSale?.liquidation.status ||
            CommissionLiquidationStatus.PENDING,
          paidAt: sale.commissionLiquidationSale?.liquidation.paidAt || null,
        });
      }

      const item = grouped.get(key);
      item.salesCount += 1;
      item.totalKg += sale.weight;
      item.totalCommission += sale.referralCommission;
      if (sale.userId) item.clientIds.add(sale.userId);
      if (sale.createdByUser?.id) {
        item.sellers.set(sale.createdByUser.id, sale.createdByUser.fullName);
      }

      if (
        sale.commissionLiquidationSale?.liquidation.status ===
        CommissionLiquidationStatus.PAID
      ) {
        item.status = CommissionLiquidationStatus.PAID;
        item.paidAt = sale.commissionLiquidationSale.liquidation.paidAt;
        item.liquidationId = sale.commissionLiquidationSale.liquidation.id;
      }
    }

    let rows = Array.from(grouped.values()).map((item) => {
      const sellers = Array.from(item.sellers.entries()).map(([id, name]) => ({
        id,
        name,
      }));
      return {
        month: item.month,
        referral: item.referral,
        sellers,
        salesCount: item.salesCount,
        totalClients: item.clientIds.size,
        totalKg: item.totalKg,
        totalCommission: item.totalCommission,
        currency: CommissionCurrency.USD,
        status: item.status,
        paidAt: item.paidAt,
        liquidationId: item.liquidationId,
      };
    });

    if (params.status) {
      rows = rows.filter((item) => item.status === params.status);
    }

    const page = Number(params.page || 1);
    const limit = Number(params.limit || 10);
    const start = (page - 1) * limit;

    return {
      data: rows.slice(start, start + limit),
      total: rows.length,
      page,
      limit,
      totalPages: Math.ceil(rows.length / limit),
    };
  }

  async findMonthDetail(month: string, referralId: string) {
    const { start, end } = this.monthRange(month);

    return this.prisma.sale.findMany({
      where: {
        commissionReferralId: referralId,
        createdAt: {
          gte: start,
          lt: end,
        },
      },
      select: {
        id: true,
        createdAt: true,
        weight: true,
        referralCommission: true,
        commissionRatePerKg: true,
        commissionCurrency: true,
        commissionState: true,
        user: {
          select: {
            id: true,
            code: true,
            fullName: true,
          },
        },
        createdByUser: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async generateLiquidations(month: string, user: User, referralId?: string) {
    const { start, end } = this.monthRange(month);

    const pendingSales = await this.prisma.sale.findMany({
      where: {
        commissionState: ReferralCommissionState.PENDING,
        commissionReferralId: referralId || { not: null },
        createdAt: {
          gte: start,
          lt: end,
        },
      },
      select: {
        id: true,
        userId: true,
        weight: true,
        referralCommission: true,
        commissionReferralId: true,
      },
    });

    const groups = new Map<string, typeof pendingSales>();
    for (const sale of pendingSales) {
      if (!sale.commissionReferralId) continue;
      if (!groups.has(sale.commissionReferralId)) {
        groups.set(sale.commissionReferralId, []);
      }
      groups.get(sale.commissionReferralId)!.push(sale);
    }

    const results: any[] = [];

    for (const [groupReferralId, groupSales] of groups.entries()) {
      const totalSales = groupSales.length;
      const totalClients = new Set(groupSales.map((sale) => sale.userId).filter(Boolean))
        .size;
      const totalKg = groupSales.reduce((acc, sale) => acc + sale.weight, 0);
      const totalCommission = groupSales.reduce(
        (acc, sale) => acc + sale.referralCommission,
        0,
      );

      const res = await this.prisma.$transaction(async (tx) => {
        const existing = await tx.commissionLiquidation.findUnique({
          where: {
            month_commissionReferralId: {
              month: start,
              commissionReferralId: groupReferralId,
            },
          },
        });

        if (existing?.status === CommissionLiquidationStatus.PAID) {
          return existing;
        }

        const liquidation = await tx.commissionLiquidation.upsert({
          where: {
            month_commissionReferralId: {
              month: start,
              commissionReferralId: groupReferralId,
            },
          },
          create: {
            month: start,
            commissionReferralId: groupReferralId,
            totalSales,
            totalClients,
            totalKg,
            totalCommission,
            currency: CommissionCurrency.USD,
            status: CommissionLiquidationStatus.PENDING,
          },
          update: {
            totalSales,
            totalClients,
            totalKg,
            totalCommission,
            currency: CommissionCurrency.USD,
            status: CommissionLiquidationStatus.PENDING,
            paidAt: null,
            paidBy: null,
            notes: null,
            updatedAt: new Date(),
          },
        });

        await tx.commissionLiquidationSale.deleteMany({
          where: {
            liquidationId: liquidation.id,
          },
        });

        await tx.commissionLiquidationSale.createMany({
          data: groupSales.map((sale) => ({
            liquidationId: liquidation.id,
            saleId: sale.id,
          })),
          skipDuplicates: true,
        });

        return liquidation;
      });

      results.push(res);
    }

    return {
      month: start,
      generatedBy: user.id,
      count: results.length,
      data: results,
    };
  }

  async payLiquidation(id: string, notes: string | undefined, user: User) {
    return this.prisma.$transaction(async (tx) => {
      const liquidation = await tx.commissionLiquidation.findUnique({
        where: { id },
        include: {
          sales: {
            select: {
              saleId: true,
            },
          },
        },
      });

      if (!liquidation) {
        throw new NotFoundException('Commission liquidation not found');
      }

      if (liquidation.status === CommissionLiquidationStatus.PAID) {
        return liquidation;
      }

      const paidAt = new Date();

      const updated = await tx.commissionLiquidation.update({
        where: { id },
        data: {
          status: CommissionLiquidationStatus.PAID,
          paidAt,
          paidBy: user.id,
          notes: notes || null,
        },
      });

      const saleIds = liquidation.sales.map((sale) => sale.saleId);
      if (saleIds.length) {
        await tx.sale.updateMany({
          where: { id: { in: saleIds } },
          data: { commissionState: ReferralCommissionState.PAID },
        });
      }

      return updated;
    });
  }

  getRates(params: RatesListDto) {
    const where: Prisma.ReferralCommissionRateWhereInput = {};

    if (params.referralId) where.referralId = params.referralId;

    if (params.from || params.to) {
      const from = params.from ? new Date(params.from) : undefined;
      const to = params.to ? new Date(params.to) : undefined;

      where.AND = [
        ...(from ? [{ validTo: { gte: from } }] : []),
        ...(to ? [{ validFrom: { lte: to } }] : []),
      ];
    }

    return this.prisma.referralCommissionRate.findMany({
      where,
      include: {
        referral: { select: { id: true, name: true } },
        createdByUser: { select: { id: true, fullName: true } },
      },
      orderBy: [{ validFrom: 'desc' }],
    });
  }

  private async validateRateRange(
    referralId: string,
    validFrom: Date,
    validTo: Date,
    rateIdToExclude?: string,
  ) {
    if (validFrom > validTo) {
      throw new BadRequestException('validFrom cannot be greater than validTo');
    }

    const overlapping = await this.prisma.referralCommissionRate.findFirst({
      where: {
        referralId,
        ...(rateIdToExclude ? { id: { not: rateIdToExclude } } : {}),
        validFrom: { lte: validTo },
        validTo: { gte: validFrom },
      },
      select: { id: true },
    });

    if (overlapping) {
      throw new BadRequestException(
        'Ya existe una tarifa de comisión que se superpone para este referido',
      );
    }
  }

  async createRate(payload: CreateRateDto, user: User) {
    const validFrom = new Date(payload.validFrom);
    const validTo = new Date(payload.validTo);
    if (Number.isNaN(validFrom.getTime()) || Number.isNaN(validTo.getTime())) {
      throw new BadRequestException('Invalid validFrom/validTo date');
    }

    await this.validateRateRange(payload.referralId, validFrom, validTo);

    return this.prisma.referralCommissionRate.create({
      data: {
        referralId: payload.referralId,
        commissionPerKg: Number(payload.commissionPerKg),
        currency: CommissionCurrency.USD,
        validFrom,
        validTo,
        createdBy: user.id,
      },
    });
  }

  async updateRate(id: string, payload: UpdateRateDto) {
    const existing = await this.prisma.referralCommissionRate.findUnique({
      where: { id },
    });

    if (!existing) throw new NotFoundException('Commission rate not found');

    const referralId = payload.referralId || existing.referralId;
    const validFrom = payload.validFrom ? new Date(payload.validFrom) : existing.validFrom;
    const validTo = payload.validTo ? new Date(payload.validTo) : existing.validTo;
    if (Number.isNaN(validFrom.getTime()) || Number.isNaN(validTo.getTime())) {
      throw new BadRequestException('Invalid validFrom/validTo date');
    }

    await this.validateRateRange(referralId, validFrom, validTo, id);

    return this.prisma.referralCommissionRate.update({
      where: { id },
      data: {
        referralId,
        commissionPerKg:
          payload.commissionPerKg != null
            ? Number(payload.commissionPerKg)
            : existing.commissionPerKg,
        validFrom,
        validTo,
      },
    });
  }
}
