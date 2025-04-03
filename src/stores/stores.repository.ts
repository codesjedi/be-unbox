import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';

import { PrismaService } from '@db/prisma/prisma.service';

@Injectable()
export class StoresRepository {
  constructor(private prisma: PrismaService) {}

  create(data: CreateStoreDto) {
    return this.prisma.store.create({ data });
  }

  findAll() {
    return this.prisma.store.findMany();
  }

  async findOne(id: string) {
    const store = await this.prisma.store.findFirst({ where: { id } });
    if (!store) throw new NotFoundException(`Store not found`);
    return store;
  }

  async update(id: string, data: UpdateStoreDto) {
    await this.findOne(id);
    return this.prisma.store.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.store.delete({ where: { id } });
  }
}
