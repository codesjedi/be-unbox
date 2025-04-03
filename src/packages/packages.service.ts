import { Injectable } from '@nestjs/common';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { PackagesRepository } from './packages.repository';

@Injectable()
export class PackagesService {
  constructor(private packagesRepository: PackagesRepository) {}

  create(payload: CreatePackageDto) {
    return this.packagesRepository.create(payload);
  }

  findAll() {
    return this.packagesRepository.findAll();
  }

  findOne(id: string) {
    return this.packagesRepository.findOne(id);
  }

  update(id: string, payload: UpdatePackageDto) {
    return this.packagesRepository.update(id, payload);
  }

  remove(id: string) {
    return this.packagesRepository.remove(id);
  }
}
