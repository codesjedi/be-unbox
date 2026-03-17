import { Injectable, Logger } from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { PackagesRepository } from './packages.repository';
import {
  Currency,
  DeliveryPaymentStates,
  DeliveryStates,
  Package,
  PackageStates,
  PaymentMethod,
  ReferralCommissionState,
  SaleTerms,
  User,
} from '@prisma/client';
import { PackageListDto } from './dto/package-list.dto';
import { canTransition } from './utils/package-states-transitions';
import { MailService } from 'src/mail/mail.service';
import { SettingsService } from 'src/settings/settings.service';
import { WhatsappService } from 'src/whatsapp/whatsapp.service';
import { PackageWithRelations } from './dto/package-payloads';
import { PrismaService } from '@db/prisma/prisma.service';
import { calculatePackagePrice } from '@common/utils/calculate-package-price';
import { CommissionsService } from 'src/commissions/commissions.service';
import {
  getNextBusinessDay,
  isBusinessDay,
  isValidTimeRange,
} from '@common/utils/business-days.util';
import { addDays } from 'date-fns';
import { buildInitialStatusChangeEntry, registerPackageStatusChanges } from './utils/package-status-history.util';
import { buildWhatsAppPhone } from 'src/whatsapp/utils/phone-normalizer.util';
import { calculateInDepositPriceSummary } from './utils/in-deposit-pricing-summary';

@Injectable()
export class PackagesService {
  constructor(
    private mailService: MailService,
    private whatsappService: WhatsappService,
    private settingsService: SettingsService,
    private packagesRepository: PackagesRepository,
    private commissionsService: CommissionsService,
    private prisma: PrismaService,
  ) { }

  async create(payload: CreatePackageDto, createdByUser: User) {
    const pkg = await this.packagesRepository.create(payload);
    await this.prisma.packageStatusChange.create({
      data: buildInitialStatusChangeEntry(
        pkg.id,
        pkg.status,
        createdByUser.id,
      ),
    });

    if (pkg.status === PackageStates.IN_PROVIDER) {
      // Notificar asincronamente
      (async () => {
        try {
          const user = await this.prisma.user.findUnique({
            where: { id: payload.userId },
          });

          if (user && user.active) {
            await this.mailService.sendMail(
              user.email,
              'received-package',
              user,
              {
                userId: user.id,
                packageId: pkg.id,
              },
            );
          }
        } catch (error) {
          Logger.error(
            `Failed to send received-package email for manual creation of package ${pkg.trackingId}: ${error.message}`,
            'PackagesService',
          );
        }
      })();
    }

    return pkg;
  }

  async findAll(params: PackageListDto, user: User) {
    const result = await this.packagesRepository.findAll(params, user);

    const dataWithPrices = result.data.map((pkg: any) => {
      if (!pkg.provider) {
        return pkg;
      }

      const basePrice = calculatePackagePrice(
        { ...pkg, provider: pkg.provider },
        pkg.user ? { ...pkg.user, fees: pkg.user.fees || [] } : undefined,
      );

      const totalAdditionalCosts = (pkg.additionalCosts || []).reduce(
        (sum: number, cost: any) => sum + cost.cost,
        0,
      );

      const totalAdditionalCostsGs = totalAdditionalCosts * pkg.exchange;

      return {
        ...pkg,
        price: {
          baseNormal: basePrice.normalPrice,
          baseDiscount: basePrice.discountPrice,
          additionalCosts: totalAdditionalCosts,
          totalNormal: basePrice.normalPrice + totalAdditionalCosts,
          totalDiscount: basePrice.discountPrice + totalAdditionalCosts,
          baseNormalGs: basePrice.normalPrice * pkg.exchange,
          baseDiscountGs: basePrice.discountPrice * pkg.exchange,
          additionalCostsGs: totalAdditionalCostsGs,
          totalNormalGs: basePrice.normalPrice * pkg.exchange + totalAdditionalCostsGs,
          totalDiscountGs: basePrice.discountPrice * pkg.exchange + totalAdditionalCostsGs,
        },
      };
    });

    return {
      ...result,
      data: dataWithPrices,
    };
  }

  findMany(ids: string[]) {
    return this.packagesRepository.findMany(ids);
  }

  userInDepositPackagesSummary(user: User) {
    return this.packagesRepository.userInDepositPackagesSummary(user);
  }

  userInDepositPackages(user: User) {
    return this.packagesRepository.userInDepositPackages(user);
  }

  summary(params: PackageListDto, user: User) {
    return this.packagesRepository.summary(params, user);
  }

  async findOne(id: string, user: User) {
    const pkg = await this.packagesRepository.findOne(id, user);

    if (!pkg.provider) {
      return pkg;
    }

    const basePrice = calculatePackagePrice(
      { ...pkg, provider: pkg.provider },
      pkg.user ? { ...pkg.user, fees: pkg.user.fees || [] } : undefined,
    );

    const totalAdditionalCosts = (pkg.additionalCosts || []).reduce(
      (sum, cost) => sum + cost.cost,
      0,
    );

    const totalAdditionalCostsGs = totalAdditionalCosts * pkg.exchange;

    return {
      ...pkg,
      price: {
        baseNormal: basePrice.normalPrice,
        baseDiscount: basePrice.discountPrice,
        additionalCosts: totalAdditionalCosts,
        totalNormal: basePrice.normalPrice + totalAdditionalCosts,
        totalDiscount: basePrice.discountPrice + totalAdditionalCosts,
        baseNormalGs: basePrice.normalPrice * pkg.exchange,
        baseDiscountGs: basePrice.discountPrice * pkg.exchange,
        additionalCostsGs: totalAdditionalCostsGs,
        totalNormalGs: basePrice.normalPrice * pkg.exchange + totalAdditionalCostsGs,
        totalDiscountGs: basePrice.discountPrice * pkg.exchange + totalAdditionalCostsGs,
      },
    };
  }

  async update(id: string, payload: UpdatePackageDto, user: User) {
    await this.findOne(id, user);
    return this.packagesRepository.update(id, payload, user);
  }

  async remove(id: string, user: User) {
    // Obtener el paquete completo con todas las relaciones antes de eliminarlo
    const pkg = await this.prisma.package.findUnique({
      where: { id },
      include: { provider: true, user: true },
    });

    if (!pkg) {
      throw new Error('Package not found');
    }

    // Eliminar el paquete
    const deletedPackage = await this.packagesRepository.remove(id, user);
    const deletedAt = new Date();

    // Buscar usuarios con el permiso PACKAGE_DELETE_NOTIFICATION
    const usersToNotify = await this.prisma.user.findMany({
      where: {
        active: true,
        role: {
          OR: [
            { isAdmin: true },
            {
              rolePermissions: {
                some: {
                  permission: {
                    name: 'PACKAGE_DELETE_NOTIFICATION',
                  },
                },
              },
            },
          ],
        },
      },
      select: { id: true, email: true, fullName: true },
    });

    // Enviar notificaciones a cada usuario
    if (usersToNotify.length > 0) {
      Logger.log(
        `Sending deletion notifications to ${usersToNotify.length} users for package ${pkg.trackingId}`,
        'PackagesService',
      );

      for (const recipient of usersToNotify) {
        try {
          await this.mailService.sendMail(
            recipient.email,
            'package-deleted',
            user, // sender
            {
              packageId: pkg.id,
              userId: pkg.userId || undefined,
              deletedBy: user.id,
              deletedAt: deletedAt,
            },
          );
        } catch (error) {
          Logger.error(
            `Failed to send deletion notification to ${recipient.email}: ${error.message}`,
            'PackagesService',
          );
        }
      }
    } else {
      Logger.warn(
        `No users with PACKAGE_DELETE_NOTIFICATION permission found. No notifications sent for package ${pkg.trackingId}`,
        'PackagesService',
      );
    }

    return deletedPackage;
  }

  linkToInvoice(ids: string[], invoiceId: string) {
    return this.packagesRepository.linkToInvoice(ids, invoiceId);
  }

  async availableForSale(ids: string[]) {
    const packages = await this.packagesRepository.findMany(ids);
    const available = !packages.some(
      (pkg) => pkg.sold || pkg.status !== PackageStates.IN_DEPOSIT,
    );
    return available;
  }

  async changeState(
    packagesIds: string[],
    state: PackageStates,
    changedByUser: User,
  ) {
    const packages = await this.packagesRepository.findMany(packagesIds);

    const validatedPackageIds = this.validateTransitions(packages, state);
    console.log('Validated', validatedPackageIds)

    const result = await this.packagesRepository.changeState(
      validatedPackageIds,
      state,
      changedByUser,
    );

    if (state === PackageStates.IN_DEPOSIT) {
      const packagesToNotify = packages.filter((pkg) => validatedPackageIds.includes(pkg.id));

      // las notificaciones se procesan en background sin bloquear la respuesta del endpoint
      this.handleInDepositStateAsync(packagesToNotify, changedByUser);
    }

    return result;
  }

  private validateTransitions(packages: Package[], newState: PackageStates) {
    const currentStates = [...new Set(packages.map((pkg) => pkg.status))];
    let validatedIds: string[] = [];

    for (const currentState of currentStates) {
      const can = canTransition(currentState, newState);

      if (!can) {
        Logger.warn(`Cannot transition from ${currentState} to ${newState}. Skipping packages status change`)
        continue
      }

      const validatedPackages = packages.filter((pkg) => pkg.status === currentState)
      validatedIds = [...validatedIds, ...validatedPackages.map((pkg) => pkg.id)]
    }

    return validatedIds
  }

  /**
   * Maneja las acciones asociadas al estado IN_DEPOSIT en background:
   *  - Envío de correos
   *  - Envío de WhatsApp
   * 
   * IMPORTANTE: Este método se ejecuta de forma asíncrona sin bloquear
   * el endpoint. Los errores se logean pero no se propagan.
   */
  private handleInDepositStateAsync(
    packages: PackageWithRelations[],
    changedByUser: User,
  ): void {
    // Ejecutar en el siguiente tick para no bloquear
    (async () => {
      const startTime = Date.now();
      Logger.log(`[Background] Starting IN_DEPOSIT notifications for ${packages.length} packages`, 'PackagesService');

      try {
        const autoDeliveredPackageIds = await this.processAutoDelivery(packages, changedByUser);
        const autoDeliveredPackages = packages.filter((pkg) =>
          autoDeliveredPackageIds.has(pkg.id),
        );
        const regularPackages = packages.filter(
          (pkg) => !autoDeliveredPackageIds.has(pkg.id),
        );
        const { exchange } = await this.getGlobalValues();

        if (regularPackages.length > 0) {
          const recipients = this.getUniqueRecipientUsers(regularPackages);
          await this.notifyRegularInDepositByEmail(
            regularPackages,
            exchange,
            changedByUser,
          );
          await this.notifyRegularInDepositByWhatsapp(
            recipients,
            changedByUser,
          );
        }

        if (autoDeliveredPackages.length > 0) {
          await this.notifyAutoDeliveredByEmail(
            autoDeliveredPackages,
            changedByUser,
          );
          await this.notifyAutoDeliveredByWhatsapp(
            autoDeliveredPackages,
            changedByUser,
          );
        }

        const elapsed = Date.now() - startTime;
        Logger.log(`[Background] Completed IN_DEPOSIT notifications in ${elapsed}ms`, 'PackagesService');
      } catch (error) {
        const elapsed = Date.now() - startTime;
        Logger.error(
          `[Background] Failed IN_DEPOSIT notifications after ${elapsed}ms: ${error.message}`,
          error.stack,
          'PackagesService'
        );
      }
    })();
  }

  private async processAutoDelivery(
    packages: PackageWithRelations[],
    changedByUser: User,
  ) {
    const processed = new Set<string>();

    const provider = await this.prisma.deliveryProvider.findFirst({
      where: { name: 'Tercerizado' },
      select: { id: true, name: true },
    });
    if (!provider) {
      Logger.warn('[AutoDelivery] Default provider "Tercerizado" not found');
      return processed;
    }

    const holidays = await this.settingsService.getHolidays();
    const holidayDates = holidays.map((holiday) => new Date(holiday.date));

    for (const pkg of packages) {
      if (!pkg.userId) continue;

      try {
        const processedNow = await this.tryAutoDeliverPackage(
          pkg.id,
          provider.id,
          holidayDates,
          changedByUser,
        );

        if (processedNow) processed.add(pkg.id);
      } catch (error) {
        Logger.warn(
          `[AutoDelivery] Failed for package ${pkg.id}: ${error.message}`,
        );
      }
    }

    return processed;
  }

  private async tryAutoDeliverPackage(
    packageId: string,
    providerId: string,
    holidayDates: Date[],
    changedByUser: User,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const pkg = await tx.package.findUnique({
        where: { id: packageId },
        include: {
          provider: true,
          user: {
            include: {
              fees: {
                where: { valid: true },
                orderBy: { validFrom: 'desc' },
              },
            },
          },
          salePackages: {
            select: { id: true },
            take: 1,
          },
          deliveryPackages: {
            select: { id: true },
            take: 1,
          },
        },
      });

      if (!pkg || !pkg.userId || !pkg.user) return false;
      if (pkg.status !== PackageStates.IN_DEPOSIT || pkg.sold) return false;
      if (pkg.salePackages.length > 0 || pkg.deliveryPackages.length > 0)
        return false;

      const user = await tx.user.findUnique({
        where: { id: pkg.userId },
        include: {
          referral: {
            select: {
              commissionPerKg: true,
            },
          },
          autoDeliveryAddress: {
            include: {
              city: true,
            },
          },
        },
      });

      if (!user || !user.autoDeliveryEnabled) return false;

      if (
        !user.autoDeliveryAddress ||
        !user.autoDeliveryAddress.active ||
        user.autoDeliveryAddress.userId !== user.id ||
        user.autoDeliveryScheduleStartHour == null ||
        user.autoDeliveryScheduleEndHour == null
      ) {
        await tx.user.update({
          where: { id: user.id },
          data: {
            autoDeliveryEnabled: false,
          },
        });
        Logger.warn(
          `[AutoDelivery] Auto-disabled user ${user.code}: missing/invalid auto delivery config`,
        );
        return false;
      }

      const providerPrice = await tx.providerZonePrice.findFirst({
        where: {
          providerId,
          cityId: user.autoDeliveryAddress.cityId,
        },
      });

      if (!providerPrice) {
        await tx.user.update({
          where: { id: user.id },
          data: {
            autoDeliveryEnabled: false,
          },
        });
        Logger.warn(
          `[AutoDelivery] Auto-disabled user ${user.code}: provider price not found for city`,
        );
        return false;
      }

      let scheduleDate = addDays(new Date(), 1);
      while (!isBusinessDay(scheduleDate, holidayDates)) {
        scheduleDate = addDays(scheduleDate, 1);
      }

      let scheduleStartTime = new Date(scheduleDate);
      scheduleStartTime.setHours(user.autoDeliveryScheduleStartHour, 0, 0, 0);

      let scheduleEndTime = new Date(scheduleDate);
      scheduleEndTime.setHours(user.autoDeliveryScheduleEndHour, 0, 0, 0);

      // Move to next business day until configured time range is valid.
      let timeValidation = isValidTimeRange(
        scheduleDate,
        scheduleStartTime,
        scheduleEndTime,
      );
      let attempt = 0;
      while (!timeValidation.valid && attempt < 10) {
        scheduleDate = getNextBusinessDay(scheduleDate, holidayDates);
        scheduleStartTime = new Date(scheduleDate);
        scheduleStartTime.setHours(user.autoDeliveryScheduleStartHour, 0, 0, 0);
        scheduleEndTime = new Date(scheduleDate);
        scheduleEndTime.setHours(user.autoDeliveryScheduleEndHour, 0, 0, 0);
        timeValidation = isValidTimeRange(
          scheduleDate,
          scheduleStartTime,
          scheduleEndTime,
        );
        attempt += 1;
      }

      if (!timeValidation.valid) {
        await tx.user.update({
          where: { id: user.id },
          data: {
            autoDeliveryEnabled: false,
          },
        });
        Logger.warn(
          `[AutoDelivery] Auto-disabled user ${user.code}: invalid schedule range`,
        );
        return false;
      }

      const packagePrice = calculatePackagePrice(
        {
          weight: pkg.weight,
          exchange: pkg.exchange,
          provider: pkg.provider,
          providerId: pkg.providerId,
        } as any,
        {
          ...pkg.user,
          fees: pkg.user.fees || [],
        } as any,
      );

      const packageAmountUsd = packagePrice.discountPrice;
      const packageFee = pkg.weight > 0 ? packageAmountUsd / pkg.weight : 0;

      const freeDelivery =
        user.autoDeliveryAddress.city.name === 'ASUNCION' && pkg.weight >= 2;
      const deliveryAmountUsd = freeDelivery
        ? 0
        : providerPrice.salePrice / pkg.exchange;
      const deliveryCostUsd = providerPrice.costPrice / pkg.exchange;
      const saleAmount = packageAmountUsd + deliveryAmountUsd;
      const saleDate = new Date();
      const defaultRate = user.referral?.commissionPerKg || 0;
      const resolvedRate = user.referralId
        ? await this.commissionsService.resolveCommissionRate(
            user.referralId,
            saleDate,
          )
        : null;
      const commissionRatePerKg =
        resolvedRate?.ratePerKg != null ? resolvedRate.ratePerKg : defaultRate;
      const commissionState = user.referralId
        ? ReferralCommissionState.PENDING
        : ReferralCommissionState.NOT_APPLICABLE;
      const referralCommission = user.referralId
        ? commissionRatePerKg * pkg.weight
        : 0;

      const delivery = await tx.delivery.create({
        data: {
          description: `Delivery ${user.autoDeliveryAddress.city.name}`,
          trackingId: null,
          providerId,
          userAddressId: user.autoDeliveryAddressId!,
          scheduleDate,
          scheduleStartTime,
          scheduleEndTime,
          cost: deliveryCostUsd,
          deliveryAmount: deliveryAmountUsd,
          itemsAmount: packageAmountUsd,
          totalAmount: saleAmount,
          exchange: pkg.exchange,
          paymentVerified: false,
          status: DeliveryStates.REQUESTED,
          userPayment: DeliveryPaymentStates.PENDING,
          deliveryPayment: DeliveryPaymentStates.PENDING,
          packages: {
            create: {
              packageId: pkg.id,
            },
          },
        },
      });

      await tx.sale.create({
        data: {
          amount: saleAmount,
          exchange: pkg.exchange,
          paid: false,
          paidAt: null,
          saleTerms: SaleTerms.CREDIT,
          creditDays: 0,
          weight: pkg.weight,
          referralCommission,
          commissionState,
          commissionRatePerKg: user.referralId ? commissionRatePerKg : null,
          commissionCurrency: Currency.USD,
          commissionCalculatedAt: user.referralId ? saleDate : null,
          ...(user.referralId && {
            commissionReferral: { connect: { id: user.referralId } },
          }),
          exoneratedIva: false,
          user: {
            connect: { id: user.id },
          },
          createdByUser: {
            connect: {
              id: changedByUser.id,
            },
          },
          payments: {
            create: {
              method: PaymentMethod.CASH,
              amount: saleAmount,
              currency: Currency.USD,
              verified: false,
            },
          },
          packages: {
            create: {
              packageId: pkg.id,
              fee: packageFee,
              amount: packageAmountUsd,
              exchange: pkg.exchange,
              description: pkg.description,
            },
          },
          deliveries: {
            create: {
              deliveryId: delivery.id,
              description: delivery.description,
              chargedToUser: true,
              amount: deliveryAmountUsd,
            },
          },
        },
      });

      await tx.package.update({
        where: { id: pkg.id },
        data: {
          sold: true,
          delivery: true,
          status: PackageStates.DELIVERY,
          lastStatusChange: new Date(),
        },
      });
      await registerPackageStatusChanges(
        tx,
        [{ id: pkg.id, status: pkg.status }],
        PackageStates.DELIVERY,
        changedByUser.id,
      );

      Logger.log(
        `[AutoDelivery] Created automatic sale+delivery for package ${pkg.trackingId} (user ${user.code})`,
      );
      return true;
    });
  }

  /**
   * Obtiene las tarifas necesarias desde SettingsService.
   */
  private async getGlobalValues() {
    const discountFee = Number(
      (await this.settingsService.getStandardFee()).value,
    );
    const normalFee = Number((await this.settingsService.getExtraFee()).value);
    const exchange = Number((await this.settingsService.getExchange()).value);
    return { discountFee, normalFee, exchange };
  }

  /**
   * Retorna una lista de usuarios únicos vinculados a los paquetes.
   */
  private getUniqueRecipientUsers(packages: PackageWithRelations[]): User[] {
    const recipientsUsersMap = new Map<string, User>();
    for (const pkg of packages) {
      if (pkg.user && !recipientsUsersMap.has(pkg.user.id)) {
        recipientsUsersMap.set(pkg.user.id, pkg.user);
      }
    }
    return Array.from(recipientsUsersMap.values());
  }

  /**
   * Envía correos a cada paquete en depósito.
   */
  private async notifyRegularInDepositByEmail(
    packages: PackageWithRelations[],
    exchange: number,
    changedByUser: User,
  ) {
    await this.notifyByEmail(packages, exchange, changedByUser);
  }

  /**
   * Envía correos específicos por paquete para auto delivery.
   */
  private async notifyAutoDeliveredByEmail(
    packages: PackageWithRelations[],
    changedByUser: User,
  ) {
    for (const pkg of packages) {
      if (!pkg.userId) {
        Logger.warn(
          `Failed to send AUTO_DELIVERY email for package ${pkg.trackingId}: No user linked to package`,
        );
        continue;
      }

      const recipient = pkg.user;

      if (!recipient?.active) {
        Logger.warn(
          `Skipping AUTO_DELIVERY email for package ${pkg.trackingId}: User ${recipient?.id} is inactive`,
        );
        continue;
      }

      const notificationPayload = await this.getAutoDeliveryNotificationPayload(
        pkg.id,
      );

      if (!notificationPayload) {
        Logger.warn(
          `Skipping AUTO_DELIVERY email for package ${pkg.trackingId}: Delivery payload not found`,
        );
        continue;
      }

      await this.mailService.sendMail(
        recipient.email,
        'package-in-deposit-auto-delivery',
        changedByUser,
        {
          userId: recipient.id,
          packageId: pkg.id,
          deliveryId: notificationPayload.deliveryId,
        },
      );
    }
  }

  private async notifyByEmail(
    packages: PackageWithRelations[],
    exchange: number,
    changedByUser: User,
  ) {
    for (const pkg of packages) {
      if (!pkg.userId) {
        Logger.warn(
          `Failed to send IN_DEPOSIT notification for package ${pkg.trackingId}: No user linked to package`,
        );
        continue;
      }

      const recipient = pkg.user;

      if (!recipient.active) {
        Logger.warn(
          `Skipping IN_DEPOSIT notification for package ${pkg.trackingId}: User ${recipient.id} is inactive`,
        );
        continue;
      }

      await this.mailService.sendMail(
        recipient.email,
        'package-in-deposit',
        changedByUser,
        {
          userId: recipient.id,
          packageId: pkg.id,
        }

      )
    }
  }

  /**
   * Envía mensajes de WhatsApp a cada usuario único.
   */
  private async notifyRegularInDepositByWhatsapp(
    recipients: User[],
    sender: User,
  ) {
    await this.notifyByWhatsapp(recipients, sender);
  }

  /**
   * Envía mensajes de WhatsApp específicos por paquete para auto delivery.
   */
  private async notifyAutoDeliveredByWhatsapp(
    packages: PackageWithRelations[],
    sender: User,
  ) {
    for (const pkg of packages) {
      const recipient = pkg.user;

      if (!recipient?.active) {
        Logger.warn(
          `Skipping AUTO_DELIVERY whatsapp for package ${pkg.trackingId}: User ${recipient?.id} is inactive`,
        );
        continue;
      }

      const notificationPayload = await this.getAutoDeliveryNotificationPayload(
        pkg.id,
      );

      if (!notificationPayload) {
        Logger.warn(
          `Skipping AUTO_DELIVERY whatsapp for package ${pkg.trackingId}: Delivery payload not found`,
        );
        continue;
      }

      try {
        const phone = buildWhatsAppPhone(
          recipient.countryCode,
          recipient.phone,
        );

        await this.whatsappService.sendAutoDeliveryCreatedTemplate(
          recipient,
          phone,
          {
            trackingId: notificationPayload.trackingId,
            address: notificationPayload.address,
            scheduleDate: notificationPayload.scheduleDate,
            scheduleTimeRange: notificationPayload.scheduleTimeRange,
            baseAmountGs: notificationPayload.baseAmountGs,
            additionalAmountGs: notificationPayload.additionalAmountGs,
            deliveryAmountGs: notificationPayload.deliveryAmountGs,
            totalAmountGs: notificationPayload.totalAmountGs,
          },
          sender,
        );
      } catch (error) {
        Logger.warn(
          `Error sending AUTO_DELIVERY whatsapp for package ${pkg.trackingId}: ${error.message}`,
        );
      }
    }
  }

  private async notifyByWhatsapp(recipients: User[], sender: User) {
    for (const recipient of recipients) {
      if (!recipient.active) {
        Logger.warn(
          `Skipping WhatsApp notification for user ${recipient.code}: User is inactive`,
        );
        continue;
      }

      try {
        const data =
          await this.packagesRepository.userInDepositPackagesSummary(recipient);
        const baseGs = Number(data.totalUsd.totalDiscountGs.toFixed(0));
        const additionalGs = Number(
          (data.totalUsd.additionalCostsGs || 0).toFixed(0),
        );
        const totalWithAdditionalGs = Number(
          (
            data.totalUsd.totalDiscountWithAdditionalGs ||
            data.totalUsd.totalDiscountGs
          ).toFixed(0),
        );

        const phone = buildWhatsAppPhone(
          recipient.countryCode,
          recipient.phone,
        );

        await this.whatsappService.sendInDepositTemplateWithFallback(
          recipient,
          phone,
          data.count,
          {
            baseAmountGs: baseGs,
            additionalAmountGs: additionalGs,
            totalAmountGs: totalWithAdditionalGs,
          },
          sender,
        );
      } catch (error) {
        Logger.warn(
          `Error sending whatsapp message for user ${recipient.code}: ${error.message}`,
        );
      }
    }
  }

  private async getAutoDeliveryNotificationPayload(packageId: string) {
    const pkg = await this.prisma.package.findUnique({
      where: { id: packageId },
      include: {
        provider: true,
        additionalCosts: {
          where: {
            deleted: false,
          },
          select: {
            cost: true,
            exchange: true,
          },
        },
        user: {
          include: {
            fees: {
              where: { valid: true },
              orderBy: { validFrom: 'desc' },
            },
          },
        },
      },
    });

    if (!pkg || !pkg.provider || !pkg.user) {
      return null;
    }

    const delivery = await this.prisma.delivery.findFirst({
      where: {
        packages: {
          some: {
            packageId,
          },
        },
      },
      include: {
        userAddress: {
          include: {
            city: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!delivery) {
      return null;
    }

    const summary = calculateInDepositPriceSummary([
      {
        weight: pkg.weight,
        exchange: pkg.exchange,
        provider: pkg.provider,
        user: pkg.user,
        additionalCosts: pkg.additionalCosts,
      },
    ]);

    const baseAmountGs = Number(summary.baseDiscountGs.toFixed(0));
    const additionalAmountGs = Number(summary.additionalCostsGs.toFixed(0));
    const deliveryAmountGs = Number(
      (delivery.deliveryAmount * delivery.exchange).toFixed(0),
    );
    const totalAmountGs = baseAmountGs + additionalAmountGs + deliveryAmountGs;
    const scheduleDate = delivery.scheduleDate.toLocaleDateString('es-PY');
    const scheduleStartHour = delivery.scheduleStartTime
      ? delivery.scheduleStartTime.toLocaleTimeString('es-PY', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      : '';
    const scheduleEndHour = delivery.scheduleEndTime
      ? delivery.scheduleEndTime.toLocaleTimeString('es-PY', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      : '';

    return {
      deliveryId: delivery.id,
      trackingId: pkg.trackingId,
      address: delivery.userAddress.address,
      city: delivery.userAddress.city.name,
      scheduleDate,
      scheduleStartHour,
      scheduleEndHour,
      scheduleTimeRange: `${scheduleStartHour} a ${scheduleEndHour}`,
      baseAmountGs,
      additionalAmountGs,
      deliveryAmountGs,
      totalAmountGs,
    };
  }
}
