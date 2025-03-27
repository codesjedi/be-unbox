import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserAddressDto } from './dto/create-user-address.dto';
import { UpdateUserAddressDto } from './dto/update-user-address.dto';
import { PrismaService } from '@db/prisma/prisma.service';

@Injectable()
export class UserAddressRepository {
  constructor(private prisma: PrismaService) {}

  create(data: CreateUserAddressDto) {
    return this.prisma.userAddress.create({
      data,
    });
  }

  findAll() {
    return this.prisma.userAddress.findMany();
  }

  async findOne(id: string) {
    const address = await this.prisma.userAddress.findUnique({
      where: { id },
    });
    if (!address) throw new NotFoundException(`Address not found`);

    return address;
  }

  async update(id: string, data: UpdateUserAddressDto) {
    await this.findOne(id);
    return this.prisma.userAddress.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.userAddress.delete({
      where: { id },
    });
  }
}
