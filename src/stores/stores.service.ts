import { Injectable } from '@nestjs/common';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';

import { StoresRepository } from './stores.repository';

@Injectable()
export class StoresService {
  constructor(private storesRepository: StoresRepository) {}

  create(payload: CreateStoreDto) {
    return this.storesRepository.create(payload);
  }

  findAll() {
    return this.storesRepository.findAll();
  }

  findOne(id: string) {
    return this.storesRepository.findOne(id);
  }

  update(id: string, payload: UpdateStoreDto) {
    return this.storesRepository.update(id, payload);
  }

  remove(id: string) {
    return this.storesRepository.remove(id);
  }
}
