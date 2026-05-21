import { Injectable, Logger } from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { PackagesRepository } from './packages.repository';
import {
  Currency,
  DeliveryPaymentStates,
  DeliveryStates,
  EmailFlowType,
  EmailTriggerSource,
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
import { HelgaWebhookAuditService } from 'src/helga/helga-webhook-audit.service';
import {
  getNextBusinessDay,
  isBusinessDay,
  isValidTimeRange,
} from '@common/utils/business-days.util';
import { addDays } from 'date-fns';
import {
  buildInitialStatusChangeEntry,
  registerPackageStatusChanges,
} from './utils/package-status-history.util';
import { buildWhatsAppPhone } from 'src/whatsapp/utils/phone-normalizer.util';
import { calculateInDepositPriceSummary } from './utils/in-deposit-pricing-summary';

type AutoDeliveryGroupResult = {
  userId: string;
  deliveryId: string;
  packageIds: string[];
};

type AutoDeliveryProcessResult = {
  processedPackageIds: Set<string>;
  groups: AutoDeliveryGroupResult[];
};

@Injectable()
export class PackagesService {
  constructor(
    private mailService: MailService,
    private whatsappService: WhatsappService,
    private settingsService: SettingsService,
    private packagesRepository: PackagesRepository,
    private commissionsService: CommissionsService,
    private prisma: PrismaService,
    private helgaWebhookAuditService: HelgaWebhookAuditService,
  ) {}

  async create(payload: CreatePackageDto, createdByUser: User) {
    const pkg = await this.packagesRepository.create(payload);
    await this.prisma.packageStatusChange.create({
      data: buildInitialStatusChangeEntry(pkg.id, pkg.status, createdByUser.id),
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
                flowType: EmailFlowType.RECEIVED_PACKAGE,
                triggerSource: EmailTriggerSource.API,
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
          totalNormalGs:
            basePrice.normalPrice * pkg.exchange + totalAdditionalCostsGs,
          totalDiscountGs:
            basePrice.discountPrice * pkg.exchange + totalAdditionalCostsGs,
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
        totalNormalGs:
          basePrice.normalPrice * pkg.exchange + totalAdditionalCostsGs,
        totalDiscountGs:
          basePrice.discountPrice * pkg.exchange + totalAdditionalCostsGs,
      },
    };
  }

  async getHelgaAudits(id: string, user: User) {
    const pkg = await this.findOne(id, user);
    return this.helgaWebhookAuditService.findByPackage(pkg.id, pkg.trackingId);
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
              flowType: EmailFlowType.PACKAGE_DELETED,
              triggerSource: EmailTriggerSource.API,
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
    console.log('Validated', validatedPackageIds);

    const result = await this.packagesRepository.changeState(
      validatedPackageIds,
      state,
      changedByUser,
    );

    if (state === PackageStates.IN_DEPOSIT) {
      const packagesToNotify = packages.filter((pkg) =>
        validatedPackageIds.includes(pkg.id),
      );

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
        Logger.warn(
          `Cannot transition from ${currentState} to ${newState}. Skipping packages status change`,
        );
        continue;
      }

      const validatedPackages = packages.filter(
        (pkg) => pkg.status === currentState,
      );
      validatedIds = [
        ...validatedIds,
        ...validatedPackages.map((pkg) => pkg.id),
      ];
    }

    return validatedIds;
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
      Logger.log(
        `[Background] Starting IN_DEPOSIT notifications for ${packages.length} packages`,
        'PackagesService',
      );

      try {
        const autoDeliveryResult = await this.processAutoDelivery(
          packages,
          changedByUser,
        );
        const autoDeliveredPackages = packages.filter((pkg) =>
          autoDeliveryResult.processedPackageIds.has(pkg.id),
        );
        const regularPackages = packages.filter(
          (pkg) => !autoDeliveryResult.processedPackageIds.has(pkg.id),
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

        if (autoDeliveryResult.groups.length > 0) {
          await this.notifyAutoDeliveredByEmail(
            autoDeliveryResult.groups,
            changedByUser,
          );
          await this.notifyAutoDeliveredByWhatsapp(
            autoDeliveryResult.groups,
            changedByUser,
          );
        }

        const elapsed = Date.now() - startTime;
        Logger.log(
          `[Background] Completed IN_DEPOSIT notifications in ${elapsed}ms`,
          'PackagesService',
        );
      } catch (error) {
        const elapsed = Date.now() - startTime;
        Logger.error(
          `[Background] Failed IN_DEPOSIT notifications after ${elapsed}ms: ${error.message}`,
          error.stack,
          'PackagesService',
        );
      }
    })();
  }

  private async processAutoDelivery(
    packages: PackageWithRelations[],
    changedByUser: User,
  ): Promise<AutoDeliveryProcessResult> {
    const processedPackageIds = new Set<string>();
    const groups: AutoDeliveryGroupResult[] = [];

    const provider = await this.prisma.deliveryProvider.findFirst({
      where: { name: 'Tercerizado' },
      select: { id: true, name: true },
    });
    if (!provider) {
      Logger.warn('[AutoDelivery] Default provider "Tercerizado" not found');
      return { processedPackageIds, groups };
    }

    const holidays = await this.settingsService.getHolidays();
    const holidayDates = holidays.map((holiday) => new Date(holiday.date));
    const packagesByUser = new Map<string, string[]>();

    for (const pkg of packages) {
      if (!pkg.userId) continue;

      if (!packagesByUser.has(pkg.userId)) {
        packagesByUser.set(pkg.userId, []);
      }
      packagesByUser.get(pkg.userId).push(pkg.id);
    }

    for (const packageIds of packagesByUser.values()) {
      try {
        const processedNow = await this.tryAutoDeliverUserPackages(
          packageIds,
          provider.id,
          holidayDates,
          changedByUser,
        );

        if (!processedNow) continue;

        groups.push(processedNow);
        processedNow.packageIds.forEach((id) => processedPackageIds.add(id));
      } catch (error) {
        Logger.warn(
          `[AutoDelivery] Failed for packages ${packageIds.join(',')}: ${error.message}`,
        );
      }
    }

    return { processedPackageIds, groups };
  }

  private async tryAutoDeliverUserPackages(
    packageIds: string[],
    providerId: string,
    holidayDates: Date[],
    changedByUser: User,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const packages = await tx.package.findMany({
        where: { id: { in: packageIds } },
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

      if (!packages.length) return null;

      const eligiblePackages = packages.filter((pkg) => {
        if (!pkg.userId || !pkg.user) return false;
        if (pkg.status !== PackageStates.IN_DEPOSIT || pkg.sold) return false;
        if (pkg.salePackages.length > 0 || pkg.deliveryPackages.length > 0)
          return false;
        return true;
      });

      if (!eligiblePackages.length) return null;

      const user = await tx.user.findUnique({
        where: { id: eligiblePackages[0].userId },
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

      const totalWeight = eligiblePackages.reduce(
        (sum, pkg) => sum + pkg.weight,
        0,
      );
      const pricingSummary = calculateInDepositPriceSummary(
        eligiblePackages.map((pkg) => ({
          weight: pkg.weight,
          exchange: pkg.exchange,
          provider: pkg.provider,
          user: pkg.user,
          additionalCosts: pkg.additionalCosts,
        })),
      );
      const itemsAmountUsd = pricingSummary.baseDiscount;
      const additionalAmountUsd = pricingSummary.additionalCosts;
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

      const freeDelivery =
        user.autoDeliveryAddress.city.name === 'ASUNCION' && totalWeight >= 2;
      const deliveryAmountUsd = freeDelivery
        ? 0
        : providerPrice.salePrice / eligiblePackages[0].exchange;
      const deliveryCostUsd =
        providerPrice.costPrice / eligiblePackages[0].exchange;
      const saleAmount =
        itemsAmountUsd + additionalAmountUsd + deliveryAmountUsd;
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
        ? commissionRatePerKg * totalWeight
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
          itemsAmount: itemsAmountUsd,
          totalAmount: saleAmount,
          exchange: eligiblePackages[0].exchange,
          paymentVerified: false,
          status: DeliveryStates.REQUESTED,
          userPayment: DeliveryPaymentStates.PENDING,
          deliveryPayment: DeliveryPaymentStates.PENDING,
          packages: {
            create: eligiblePackages.map((pkg) => ({
              packageId: pkg.id,
            })),
          },
        },
      });

      await tx.sale.create({
        data: {
          amount: saleAmount,
          exchange: eligiblePackages[0].exchange,
          paid: false,
          paidAt: null,
          saleTerms: SaleTerms.CREDIT,
          creditDays: 0,
          weight: totalWeight,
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
            create: eligiblePackages.map((pkg) => {
              const packageAmountUsd = this.getPackageDiscountAmount({
                weight: pkg.weight,
                provider: pkg.provider,
                user: pkg.user,
              });
              const packageFee =
                pkg.weight > 0 ? packageAmountUsd / pkg.weight : 0;

              return {
                packageId: pkg.id,
                fee: packageFee,
                amount: packageAmountUsd,
                exchange: pkg.exchange,
                description: pkg.description,
              };
            }),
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

      await tx.package.updateMany({
        where: { id: { in: eligiblePackages.map((pkg) => pkg.id) } },
        data: {
          sold: true,
          delivery: true,
          status: PackageStates.DELIVERY,
          lastStatusChange: new Date(),
        },
      });
      await registerPackageStatusChanges(
        tx,
        eligiblePackages.map((pkg) => ({ id: pkg.id, status: pkg.status })),
        PackageStates.DELIVERY,
        changedByUser.id,
      );

      Logger.log(
        `[AutoDelivery] Created automatic consolidated sale+delivery for ${eligiblePackages.length} packages (user ${user.code})`,
      );
      return {
        userId: user.id,
        deliveryId: delivery.id,
        packageIds: eligiblePackages.map((pkg) => pkg.id),
      };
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
    groups: AutoDeliveryGroupResult[],
    changedByUser: User,
  ) {
    for (const group of groups) {
      const notificationPayload = await this.getAutoDeliveryNotificationPayload(
        group.deliveryId,
      );

      if (!notificationPayload) {
        Logger.warn(
          `Skipping AUTO_DELIVERY email for delivery ${group.deliveryId}: Delivery payload not found`,
        );
        continue;
      }

      const recipient = notificationPayload.user;
      if (!recipient?.active) {
        Logger.warn(
          `Skipping AUTO_DELIVERY email for delivery ${group.deliveryId}: User ${recipient?.id} is inactive`,
        );
        continue;
      }

      await this.mailService.sendMail(
        recipient.email,
        'package-in-deposit-auto-delivery',
        changedByUser,
        {
          userId: recipient.id,
          deliveryId: notificationPayload.deliveryId,
          flowType: EmailFlowType.PACKAGE_IN_DEPOSIT_AUTO_DELIVERY,
          triggerSource: EmailTriggerSource.PACKAGE_STATE_CHANGE,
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
          flowType: EmailFlowType.PACKAGE_IN_DEPOSIT,
          triggerSource: EmailTriggerSource.PACKAGE_STATE_CHANGE,
        },
      );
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
    groups: AutoDeliveryGroupResult[],
    sender: User,
  ) {
    for (const group of groups) {
      const notificationPayload = await this.getAutoDeliveryNotificationPayload(
        group.deliveryId,
      );

      if (!notificationPayload) {
        Logger.warn(
          `Skipping AUTO_DELIVERY whatsapp for delivery ${group.deliveryId}: Delivery payload not found`,
        );
        continue;
      }

      const recipient = notificationPayload.user;
      if (!recipient?.active) {
        Logger.warn(
          `Skipping AUTO_DELIVERY whatsapp for delivery ${group.deliveryId}: User ${recipient?.id} is inactive`,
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
            packagesCount: notificationPayload.packagesCount,
            address: notificationPayload.address,
            scheduleDate: notificationPayload.scheduleDate,
            scheduleTimeRange: notificationPayload.scheduleTimeRange,
            totalNormalGs: notificationPayload.totalNormalGs,
            totalDiscountGs: notificationPayload.totalDiscountGs,
          },
          sender,
        );
      } catch (error) {
        Logger.warn(
          `Error sending AUTO_DELIVERY whatsapp for delivery ${group.deliveryId}: ${error.message}`,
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
        const totalNormalGs = Number(
          (
            data.totalUsd.totalNormalWithAdditionalGs ||
            data.totalUsd.totalNormalGs
          ).toFixed(0),
        );
        const totalDiscountGs = Number(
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
            totalNormalGs,
            totalDiscountGs,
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

  private async getAutoDeliveryNotificationPayload(deliveryId: string) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id: deliveryId },
      include: {
        packages: {
          include: {
            package: {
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
            },
          },
        },
        userAddress: {
          include: {
            city: true,
          },
        },
      },
    });

    if (!delivery || !delivery.packages.length) {
      return null;
    }

    const packages = delivery.packages
      .map((item) => item.package)
      .filter((pkg) => pkg.provider && pkg.user);

    if (!packages.length) {
      return null;
    }

    const summary = calculateInDepositPriceSummary(
      packages.map((pkg) => ({
        weight: pkg.weight,
        exchange: pkg.exchange,
        provider: pkg.provider,
        user: pkg.user,
        additionalCosts: pkg.additionalCosts,
      })),
    );

    const baseNormalGs = Number(summary.baseNormalGs.toFixed(0));
    const baseDiscountGs = Number(summary.baseDiscountGs.toFixed(0));
    const additionalAmountGs = Number(summary.additionalCostsGs.toFixed(0));
    const deliveryAmountGs = Number(
      (delivery.deliveryAmount * delivery.exchange).toFixed(0),
    );
    const totalNormalGs = baseNormalGs + additionalAmountGs + deliveryAmountGs;
    const totalDiscountGs =
      baseDiscountGs + additionalAmountGs + deliveryAmountGs;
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
      user: packages[0].user,
      packagesCount: packages.length,
      address: delivery.userAddress.address,
      city: delivery.userAddress.city.name,
      scheduleDate,
      scheduleStartHour,
      scheduleEndHour,
      scheduleTimeRange: `${scheduleStartHour} a ${scheduleEndHour}`,
      deliveryAmountGs,
      totalNormalGs,
      totalDiscountGs,
    };
  }

  private getPackageDiscountAmount(pkg: {
    weight: number;
    provider: {
      id: string;
      normalFee: number;
      extraFee: number;
    };
    user: {
      feeType: string;
      fees: {
        providerId: string | null;
        normalFee: number;
        extraFee: number;
      }[];
    };
  }) {
    const relatedFee =
      pkg.user.fees.find((fee) => fee.providerId === pkg.provider.id) || null;
    const useProviderFee = !relatedFee || pkg.user.feeType === 'STANDARD';

    if (useProviderFee) {
      return pkg.provider.normalFee * pkg.weight;
    }

    return relatedFee.normalFee * pkg.weight;
  }
}
