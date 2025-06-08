import { Injectable } from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { PackagesRepository } from './packages.repository';
import { PackageStates } from '@prisma/client';
import { PackageListDto } from './dto/package-list.dto';

@Injectable()
export class PackagesService {
  constructor(private packagesRepository: PackagesRepository) {}

  create(payload: CreatePackageDto) {
    return this.packagesRepository.create(payload);
  }

  findAll(params: PackageListDto) {
    return this.packagesRepository.findAll(params);
  }

  findMany(ids: string[]) {
    return this.packagesRepository.findMany(ids);
  }

  summary(params: PackageListDto) {
    return this.packagesRepository.summary(params);
  }

  findOne(id: string) {
    return this.packagesRepository.findOne(id);
  }

  update(id: string, payload: UpdatePackageDto) {
    return this.packagesRepository.update(id, payload);
  }

  changeState(packagesIds: string[], state: PackageStates) {
    return this.packagesRepository.changeState(packagesIds, state);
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
}
