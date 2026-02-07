import { Injectable, Logger } from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { PackagesRepository } from './packages.repository';
import { Package, PackageStates, User } from '@prisma/client';
import { PackageListDto } from './dto/package-list.dto';
import { canTransition } from './utils/package-states-transitions';
import { MailService } from 'src/mail/mail.service';
import { SettingsService } from 'src/settings/settings.service';
import { WhatsappService } from 'src/whatsapp/whatsapp.service';
import { PackageWithRelations } from './dto/package-payloads';
import { PrismaService } from '@db/prisma/prisma.service';
import { calculatePackagePrice } from '@common/utils/calculate-package-price';

@Injectable()
export class PackagesService {
  constructor(
    private mailService: MailService,
    private whatsappService: WhatsappService,
    private settingsService: SettingsService,
    private packagesRepository: PackagesRepository,
    private prisma: PrismaService,
  ) { }

  async create(payload: CreatePackageDto) {
    const pkg = await this.packagesRepository.create(payload);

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
        const { exchange } = await this.getGlobalValues();
        const recipients = this.getUniqueRecipientUsers(packages);

        await this.notifyByEmail(packages, exchange, changedByUser);
        await this.notifyByWhatsapp(recipients, changedByUser);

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
        const normalGs = Number(data.totalUsd.totalNormalGs.toFixed(0));
        const discountGs = Number(data.totalUsd.totalDiscountGs.toFixed(0));

        const phone = `${recipient.countryCode}${recipient.phone}`;

        await this.whatsappService.sendInDepositTemplate(
          recipient,
          phone,
          data.count,
          normalGs,
          discountGs,
          sender,
        );
      } catch (error) {
        Logger.warn(
          `Error sending whatsapp message for user ${recipient.code}: ${error.message}`,
        );
      }
    }
  }
}
