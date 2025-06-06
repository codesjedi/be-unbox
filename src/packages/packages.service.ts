import { Injectable } from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { PackagesRepository } from './packages.repository';
import { PackageStates } from '@prisma/client';

@Injectable()
export class PackagesService {
  constructor(private packagesRepository: PackagesRepository) {}

  create(payload: CreatePackageDto) {
    return this.packagesRepository.create(payload);
  }

  findAll(from?: Date, to?: Date, state?: PackageStates) {
    return this.packagesRepository.findAll(from, to, state);
  }

  findMany(ids: string[]) {
    return this.packagesRepository.findMany(ids);
  }

  summary(from?: Date, to?: Date, state?: PackageStates) {
    return this.packagesRepository.summary(from, to, state);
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
}
