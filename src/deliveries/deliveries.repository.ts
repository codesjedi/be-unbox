import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import {
  DeliveryPaymentStates,
  DeliveryStates,
  PackageStates,
  Prisma,
  User,
} from '@prisma/client';
import { CreateDeliveryDto } from './dtos/create-delivery.dto';
import { SettingsService } from 'src/settings/settings.service';
import { addDays, endOfDay, isBefore, startOfDay, isSameDay } from 'date-fns';
import { DeliveryListDto } from './dtos/delivery-list.dto';
import { paginate } from '@common/utils/pagination.util';
import { ChangeDeliveryStatusDto } from './dtos/change-delivery-status.dto';
import { UpdateDeliveryDto } from './dtos/update-delivery.dto';
import { Permissions } from 'src/auth/types/permissions.enum';
import {
  isBusinessDay,
  getNextBusinessDay,
  isValidTimeRange,
} from '@common/utils/business-days.util';
import { registerPackageStatusChanges } from 'src/packages/utils/package-status-history.util';

@Injectable()
export class DeliveriesRepository {
  constructor(
    private settingsService: SettingsService,
    private prisma: PrismaService,
  ) {}

  async findAll(params: DeliveryListDto, user: User) {
    const canReadDeliveries = await this.prisma.rolePermission.findFirst({
      where: {
        roleId: user.roleId,
        permission: { name: Permissions.DELIVERY_GET },
      },
    });

    const { from, to, search, paymentState, provider, status, createdByRole } =
      params;
    const where: Prisma.DeliveryWhereInput = {};

    if (!canReadDeliveries)
      where.userAddress = {
        userId: user.id,
      };

    if (status) where.status = status as DeliveryStates;

    if (paymentState) where.userPayment = paymentState as DeliveryPaymentStates;

    if (provider) where.provider = { id: provider };

    if (createdByRole)
      where.saleDeliveries = {
        some: {
          sale: {
            createdByUser: {
              roleId: createdByRole,
            },
          },
        },
      };

    if (search)
      where.OR = [
        {
          userAddress: {
            OR: [
              { city: { name: { contains: search, mode: 'insensitive' } } },
              { address: { contains: search, mode: 'insensitive' } },
              {
                user: {
                  OR: [
                    { fullName: { contains: search, mode: 'insensitive' } },
                    { code: { contains: search, mode: 'insensitive' } },
                  ],
                },
              },
            ],
          },
        },
      ];

    if (from && to)
      where.scheduleDate = {
        gte: startOfDay(from),
        lte: endOfDay(to),
      };
    else if (from) where.scheduleDate = { gte: startOfDay(from) };
    else if (to) where.scheduleDate = { lte: endOfDay(to) };

    const include: Prisma.DeliveryInclude = {
      provider: true,
      packages: {
        select: {
          package: true,
        },
      },
      saleDeliveries: {
        select: {
          saleId: true,
          sale: {
            select: {
              paid: true,
              payments: true,
              createdByUser: {
                select: {
                  id: true,
                  username: true,
                  fullName: true,
                },
              },
            },
          },
        },
      },
      userAddress: {
        select: {
          id: true,
          address: true,
          phone: true,
          hint: true,
          latitude: true,
          longitude: true,
          city: true,
          user: true,
        },
      },
    };

    return paginate({
      model: this.prisma.delivery,
      limit: params.limit,
      page: params.page,
      orderBy: { scheduleDate: 'desc' },
      where,
      include: include,
    });
  }

  async findMany(ids: string[]) {
    return this.prisma.delivery.findMany({
      where: { id: { in: ids } },
    });
  }

  async findOne(id: string) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id },
    });
    if (!delivery) throw new NotFoundException('Delivery not found');
    return delivery;
  }

  async changeStatus(payload: ChangeDeliveryStatusDto, changedByUser: User) {
    const deliveries = await this.findMany(payload.ids);

    if (deliveries.some((d) => d.status === DeliveryStates.DELIVERED))
      throw new BadRequestException(
        'One or more selected deliveries have already been delivered and cannot be updated.',
      );

    const result = await this.prisma.delivery.updateMany({
      where: { id: { in: payload.ids } },
      data: { status: payload.status },
    });

    if (payload.status === DeliveryStates.DELIVERED) {
      const packagesBeforeStateChange = await this.prisma.package.findMany({
        where: {
          deliveryPackages: {
            some: { deliveryId: { in: payload.ids } },
          },
        },
        select: { id: true, status: true },
      });

      await this.prisma.package.updateMany({
        where: {
          deliveryPackages: {
            some: { deliveryId: { in: payload.ids } },
          },
        },
        data: {
          status: PackageStates.DELIVERED,
          lastStatusChange: new Date(),
        },
      });
      await registerPackageStatusChanges(
        this.prisma,
        packagesBeforeStateChange,
        PackageStates.DELIVERED,
        changedByUser.id,
      );
    }

    return result;
  }

  async create(data: CreateDeliveryDto, requestedByCustomer = false) {
    const { packages, ...rest } = data;
    const exchange = Number((await this.settingsService.getExchange()).value);

    // Validación estándar: fecha debe ser al menos 24hs después
    if (
      isBefore(new Date(data.scheduleDate), startOfDay(addDays(new Date(), 1)))
    )
      throw new BadRequestException(
        'Schedule date must be at least 24hs after current date',
      );

    let scheduleDate = new Date(data.scheduleDate);
    let scheduleStartTime = data.scheduleStartTime
      ? new Date(data.scheduleStartTime)
      : null;
    let scheduleEndTime = data.scheduleEndTime
      ? new Date(data.scheduleEndTime)
      : null;

    // Validaciones adicionales para autogestión
    if (requestedByCustomer) {
      // Obtener holidays
      const holidays = await this.settingsService.getHolidays();
      const holidayDates = holidays.map((h) => new Date(h.date));

      // Validar y ajustar fecha a día hábil
      const originalDate = new Date(scheduleDate);
      if (!isBusinessDay(scheduleDate, holidayDates)) {
        scheduleDate = getNextBusinessDay(scheduleDate, holidayDates);
      }

      // Validar rangos horarios
      if (scheduleStartTime && scheduleEndTime) {
        // Si la fecha cambió, ajustar los horarios a la nueva fecha manteniendo la hora del día
        if (!isSameDay(originalDate, scheduleDate)) {
          const startHours = scheduleStartTime.getHours();
          const startMinutes = scheduleStartTime.getMinutes();
          const endHours = scheduleEndTime.getHours();
          const endMinutes = scheduleEndTime.getMinutes();

          scheduleStartTime = new Date(scheduleDate);
          scheduleStartTime.setHours(startHours, startMinutes, 0, 0);

          scheduleEndTime = new Date(scheduleDate);
          scheduleEndTime.setHours(endHours, endMinutes, 0, 0);
        }

        const timeValidation = isValidTimeRange(
          scheduleDate,
          scheduleStartTime,
          scheduleEndTime,
        );

        if (!timeValidation.valid) {
          throw new BadRequestException(timeValidation.error);
        }
      } else {
        throw new BadRequestException(
          'scheduleStartTime y scheduleEndTime son requeridos para autogestión',
        );
      }
    }

    return this.prisma.delivery.create({
      data: {
        ...rest,
        description: data.description,
        exchange,
        scheduleDate,
        scheduleStartTime,
        scheduleEndTime,
        packages: {
          createMany: {
            data: packages.map((item) => {
              return {
                packageId: item,
              };
            }),
          },
        },
        status: DeliveryStates.REQUESTED,
      },
      include: {
        userAddress: {
          include: {
            city: true,
          },
        },
      },
    });
  }

  update(id: string, data: UpdateDeliveryDto) {
    return this.prisma.delivery.update({
      where: { id },
      data,
    });
  }

  getProviders() {
    return this.prisma.deliveryProvider.findMany();
  }

  async providerPriceByCity(providerId: string, cityId: string) {
    const price = await this.prisma.providerZonePrice.findFirst({
      where: {
        AND: [{ providerId }, { cityId }],
      },
    });

    if (!price) throw new NotFoundException('Price not found');
    return price;
  }

  async linkToInvoice(ids: string[], invoiceId: string) {
    return this.prisma.delivery.updateMany({
      where: { id: { in: ids } },
      data: { invoiceId },
    });
  }

  async markAsPaid(id: string) {
    await this.findOne(id);
    return this.prisma.delivery.update({
      where: { id },
      data: {
        userPayment: DeliveryPaymentStates.PAID,
      },
    });
  }
}
