import { Injectable } from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { PackagesRepository } from './packages.repository';
import { PackageStates, User } from '@prisma/client';
import { PackageListDto } from './dto/package-list.dto';
import { canTransition } from './utils/package-states-transitions';

@Injectable()
export class PackagesService {
  constructor(private packagesRepository: PackagesRepository) {}

  create(payload: CreatePackageDto) {
    return this.packagesRepository.create(payload);
  }

  findAll(params: PackageListDto, user: User) {
    return this.packagesRepository.findAll(params, user);
  }

  findMany(ids: string[]) {
    return this.packagesRepository.findMany(ids);
  }

  summary(params: PackageListDto, user: User) {
    return this.packagesRepository.summary(params, user);
  }

  findOne(id: string) {
    return this.packagesRepository.findOne(id);
  }

  async update(id: string, payload: UpdatePackageDto, user: User) {
    const pkg = await this.findOne(id);
    canTransition(pkg.status, payload.status);
    return this.packagesRepository.update(id, payload);
  }

  async changeState(packagesIds: string[], state: PackageStates) {
    const packages = await this.packagesRepository.findMany(packagesIds);

    const currentStates = packages.reduce((acc, pkg) => {
      return acc.includes(pkg.status) ? acc : [...acc, pkg.status];
    }, [] as PackageStates[]);

    for (let currentState of currentStates) canTransition(currentState, state);

    const result = this.packagesRepository.changeState(packagesIds, state);

    if (state === PackageStates.IN_DEPOSIT) {
      // Send whatsapp message
    }

    return result;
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
