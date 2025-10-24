import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreatePackageAdditionalCostDto } from './dto/create-package-additional-cost.dto';
import { PrismaService } from '@db/prisma/prisma.service';
import { User } from '@prisma/client';
import { SettingsService } from 'src/settings/settings.service';

@Injectable()
export class PackageAdditionalCostsRepository {
  constructor(private prisma: PrismaService, private settingsService: SettingsService) { }

  async create(createPackageAdditionalCostDto: CreatePackageAdditionalCostDto, user: User) {
    const pkg = await this.prisma.package.findUnique({ where: { id: createPackageAdditionalCostDto.packageId } })
    const exchange = Number((await this.settingsService.getExchange()).value);

    if (pkg.status === 'DELIVERED')
      throw new BadRequestException("Cannot add additional costs to delivered packages")

    return this.prisma.packageAdditionalCost.create({
      data: {
        ...createPackageAdditionalCostDto,
        createdBy: user.id,
        exchange,
      }
    })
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
