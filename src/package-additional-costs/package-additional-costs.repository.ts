import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreatePackageAdditionalCostDto } from './dto/create-package-additional-cost.dto';
import { PrismaService } from '@db/prisma/prisma.service';
import { User } from '@prisma/client';
import { SettingsService } from 'src/settings/settings.service';
import { MailService } from 'src/mail/mail.service';

@Injectable()
export class PackageAdditionalCostsRepository {
  constructor(
    private prisma: PrismaService,
    private settingsService: SettingsService,
    private mailService: MailService,
  ) { }

  async create(createPackageAdditionalCostDto: CreatePackageAdditionalCostDto, user: User) {
    const pkg = await this.prisma.package.findUnique({
      where: { id: createPackageAdditionalCostDto.packageId },
      include: { provider: true, user: true },
    });

    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    const exchange = Number((await this.settingsService.getExchange()).value);

    if (pkg.status === 'DELIVERED')
      throw new BadRequestException("Cannot add additional costs to delivered packages")

    const additionalCost = await this.prisma.packageAdditionalCost.create({
      data: {
        ...createPackageAdditionalCostDto,
        createdBy: user.id,
        exchange,
      },
      include: {
        createdByUser: true,
      },
    });

    const adminUsers = await this.prisma.user.findMany({
      where: {
        active: true,
        role: {
          isAdmin: true,
        },
      },
      select: { id: true, email: true, fullName: true },
    });

    if (adminUsers.length > 0) {
      Logger.log(
        `Sending additional cost notifications to ${adminUsers.length} admin users for package ${pkg.trackingId}`,
        'PackageAdditionalCostsRepository',
      );

      for (const recipient of adminUsers) {
        try {
          await this.mailService.sendMail(
            recipient.email,
            'package-additional-cost',
            user,
            {
              packageId: pkg.id,
              userId: pkg.userId || undefined,
              additionalCostId: additionalCost.id,
            },
          );
        } catch (error) {
          Logger.error(
            `Failed to send additional cost notification to ${recipient.email}: ${error.message}`,
            'PackageAdditionalCostsRepository',
          );
        }
      }
    } else {
      Logger.warn(
        `No admin users found. No notifications sent for additional cost on package ${pkg.trackingId}`,
        'PackageAdditionalCostsRepository',
      );
    }

    return additionalCost;
  }

  findPackageAdditionalCosts(packageId: string) {
    return this.prisma.packageAdditionalCost.findMany({
      where: { packageId },
      include: {
        createdByUser: true,
      }
    })
  }

  async remove(id: string) {
    const additional = await this.prisma.packageAdditionalCost.findUnique({ where: { id } })

    if (!additional) throw new NotFoundException("Additional cost not found")

    const pkg = await this.prisma.package.findUnique({ where: { id: additional.packageId } })

    if (!pkg) throw new NotFoundException("Package not found")
    if (pkg.status === 'DELIVERED') throw new BadRequestException("Package is already in delivered state")

    return `This action removes a #${id} packageAdditionalCost`;
  }
}
