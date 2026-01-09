import { Injectable } from '@nestjs/common';
import { CreatePackageAdditionalCostDto } from './dto/create-package-additional-cost.dto';
import { UpdatePackageAdditionalCostDto } from './dto/update-package-additional-cost.dto';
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

  update(id: string, updatePackageAdditionalCostDto: UpdatePackageAdditionalCostDto) {
    return this.repository.update(id, updatePackageAdditionalCostDto)
  }

  remove(id: string, user: User) {
    return this.repository.remove(id, user)
  }

  restore(id: string) {
    return this.repository.restore(id)
  }
}
