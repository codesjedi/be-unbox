import { Injectable, Logger } from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { PackagesRepository } from './packages.repository';
import { Package, PackageStates, User } from '@prisma/client';
import { PackageListDto } from './dto/package-list.dto';
import { canTransition } from './utils/package-states-transitions';
import { MailService } from 'src/mail/mail.service';
import { formatAsCurrency } from '@common/utils/format-currency';
import { SettingsService } from 'src/settings/settings.service';
import { WhatsappService } from 'src/whatsapp/whatsapp.service';
import { PackageWithRelations } from './dto/package-payloads';
import { calculatePackagePrice } from '@common/utils/calculate-package-price';
import { validate } from 'class-validator';

@Injectable()
export class PackagesService {
  constructor(
    private mailService: MailService,
    private whatsappService: WhatsappService,
    private settingsService: SettingsService,
    private packagesRepository: PackagesRepository,
  ) { }

  create(payload: CreatePackageDto) {
    return this.packagesRepository.create(payload);
  }

  findAll(params: PackageListDto, user: User) {
    return this.packagesRepository.findAll(params, user);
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

  findOne(id: string) {
    return this.packagesRepository.findOne(id);
  }

  async update(id: string, payload: UpdatePackageDto, user: User) {
    await this.findOne(id);
    return this.packagesRepository.update(id, payload, user);
  }

  remove(id: string) {
    return this.packagesRepository.remove(id);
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

    if (state === PackageStates.IN_DEPOSIT)
      await this.handleInDepositState(packages.filter((pkg) => validatedPackageIds.includes(pkg.id)), changedByUser);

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
   * Maneja las acciones asociadas al estado IN_DEPOSIT:
   *  - Envío de correos
   *  - Envío de WhatsApp
   */
  private async handleInDepositState(
    packages: PackageWithRelations[],
    changedByUser: User,
  ) {
    const { normalFee, discountFee, exchange } = await this.getGlobalValues();
    const recipients = this.getUniqueRecipientUsers(packages);

    await this.notifyByEmail(
      packages,
      normalFee,
      discountFee,
      exchange,
      changedByUser,
    );
    await this.notifyByWhatsapp(recipients, changedByUser);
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
    normalFee: number,
    discountFee: number,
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
      const { normalPrice, discountPrice } = calculatePackagePrice(
        pkg,
        normalFee,
        discountFee,
        recipient,
      );

      const mailPayload = {
        title: 'Su paquete ya se encuentra en Asunción',
        subtitle: 'Su paquete está listo para ser entregado.',
        trackingId: pkg.trackingId,
        customer: `${recipient.code} - ${recipient.fullName}`,
        description: pkg.description,
        weight: `${pkg.weight} kg`,
        normalPrice: `${formatAsCurrency(normalPrice, 'USD')} - ${formatAsCurrency(normalPrice * exchange)}`,
        discountPrice: `${formatAsCurrency(discountPrice, 'USD')} - ${formatAsCurrency(discountPrice * exchange)}`,
      };

      await this.mailService.sendTemplatedMail(
        recipient.email,
        'Su paquete ya se encuentra en Asunción',
        'package-received',
        mailPayload,
        changedByUser,
      );
    }
  }

  /**
   * Envía mensajes de WhatsApp a cada usuario único.
   */
  private async notifyByWhatsapp(recipients: User[], sender: User) {
    for (const recipient of recipients) {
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
