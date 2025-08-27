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

@Injectable()
export class PackagesService {
  constructor(
    private mailService: MailService,
    private whatsappService: WhatsappService,
    private settingsService: SettingsService,
    private packagesRepository: PackagesRepository,
  ) {}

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

  async changeState(packagesIds: string[], state: PackageStates, user: User) {
    const packages = await this.packagesRepository.findMany(packagesIds);

    const currentStates = packages.reduce((acc, pkg) => {
      return acc.includes(pkg.status) ? acc : [...acc, pkg.status];
    }, [] as PackageStates[]);

    for (const currentState of currentStates)
      canTransition(currentState, state);

    const result = await this.packagesRepository.changeState(
      packagesIds,
      state,
      user,
    );

    if (state === PackageStates.IN_DEPOSIT) {
      const discountFee = Number(
        (await this.settingsService.getStandardFee()).value,
      );
      const normalFee = Number(
        (await this.settingsService.getExtraFee()).value,
      );
      const exchange = Number((await this.settingsService.getExchange()).value);

      // Send emails
      for (const pkg of packages) {
        if (!pkg.userId) {
          Logger.warn(
            `Failed to send IN_DEPOSIT notification for package ${pkg.trackingId}: No user linked to package`,
          );
          continue;
        }

        await this.sendInDepositMail(
          pkg,
          pkg.user,
          normalFee,
          discountFee,
          exchange,
        );
      }

      const recipientsUsersMap = new Map<string, User>();

      packages.forEach((pkg) => {
        const user = pkg.user;
        if (!recipientsUsersMap.has(user.id))
          recipientsUsersMap.set(user.id, user);
      });

      const recipientUsers = Array.from(recipientsUsersMap.values());

      for (const recipient of recipientUsers) {
        if (!recipient) continue;

        try {
          const data =
            await this.packagesRepository.userInDepositPackagesSummary(
              recipient,
            );
          const normalGs = Number(data.totalUsd.totalNormalGs.toFixed(0));
          const discountGs = Number(data.totalUsd.totalDiscountGs.toFixed(0));
          (
            await this.sendInDepositWhatsapp(
              recipient,
              data.count,
              normalGs,
              discountGs,
              recipient,
            )
          ).subscribe();
        } catch (error) {
          Logger.warn(
            `Error sending whatsapp message for user ${recipient.code}: ${error.message}`,
          );
        }
      }
    }

    return result;
  }

  async sendInDepositWhatsapp(
    recipientUser: User,
    count: number,
    normalAmount: number,
    discountAmount: number,
    sentBy: User,
  ) {
    const phone = `${recipientUser.countryCode}${recipientUser.phone}`;
    return this.whatsappService.sendInDepositTemplate(
      recipientUser,
      phone,
      count,
      normalAmount,
      discountAmount,
      sentBy,
    );
  }

  async sendInDepositMail(
    pkg: Package,
    user: User,
    normalFee: number,
    discountFee: number,
    exchange: number,
  ) {
    const normalPrice = pkg.weight * normalFee;
    const discountPrice = pkg.weight * discountFee;

    const mailPayload = {
      title: 'Su paquete ya se encuentra en Asunción',
      subtitle: 'Su paquete está listo para ser entregado.',
      trackingId: pkg.trackingId,
      customer: `${user.code} - ${user.name} ${user.lastName}`,
      description: pkg.description,
      weight: `${pkg.weight} kg`,
      normalPrice: `${formatAsCurrency(normalPrice, 'USD')} - ${formatAsCurrency(normalPrice * exchange)}`,
      discountPrice: `${formatAsCurrency(discountPrice, 'USD')} - ${formatAsCurrency(discountPrice * exchange)}`,
    };

    return this.mailService.sendMail(
      user.email,
      'Su paquete ya se encuentra en Asunción',
      'package-received',
      mailPayload,
      pkg,
      user,
    );
  }
}
