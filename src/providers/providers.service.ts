import { Injectable } from '@nestjs/common';
import { CreateProviderDto } from './dto/create-provider.dto';
import { UpdateProviderDto } from './dto/update-provider.dto';
import { ProvidersRepository } from './providers.repository';
import { ProviderListDto } from './dto/provider-list.dto';
import { User } from '@prisma/client';
import { PaginationDto } from '@common/dtos/pagination.dto';

@Injectable()
export class ProvidersService {
  constructor(private repository: ProvidersRepository) { }

  create(createProviderDto: CreateProviderDto) {
    return this.repository.create(createProviderDto)
  }

  findAll(params: ProviderListDto, user: User) {
    return this.repository.findAll(params, user)
  }

  findOne(id: string, user: User) {
    return this.repository.findOne(id, user)
  }

  update(id: string, updateProviderDto: UpdateProviderDto, user: User) {
    return this.repository.update(id, updateProviderDto, user)
  }

  getChanges(params: PaginationDto) {
    return this.repository.getChanges(params);
  }
}
