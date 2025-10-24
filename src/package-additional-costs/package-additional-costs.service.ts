import { Injectable } from '@nestjs/common';
import { CreatePackageAdditionalCostDto } from './dto/create-package-additional-cost.dto';
import { PackageAdditionalCostsRepository } from './package-additional-costs.repository';
import { User } from '@prisma/client';

@Injectable()
export class PackageAdditionalCostsService {
  constructor(private repository: PackageAdditionalCostsRepository) {}

  create(createPackageAdditionalCostDto: CreatePackageAdditionalCostDto, user: User) {
    return this.repository.create(createPackageAdditionalCostDto, user)
  }

  findByPackage(packageId: string) {
    return this.repository.findPackageAdditionalCosts(packageId)
  }

  remove(id: string) {
    return this.repository.remove(id)
  }
}
