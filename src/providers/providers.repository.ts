import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateProviderDto } from './dto/create-provider.dto';
import { UpdateProviderDto } from './dto/update-provider.dto';
import { PrismaService } from '@db/prisma/prisma.service';
import { ProviderListDto } from './dto/provider-list.dto';
import { paginate } from '@common/utils/pagination.util';
import { Prisma, User } from '@prisma/client';
import { PaginationDto } from '@common/dtos/pagination.dto';

@Injectable()
export class ProvidersRepository {
  constructor(private prisma: PrismaService) { }

  create(createProviderDto: CreateProviderDto) {
    return this.prisma.provider.create({
      data: createProviderDto
    })
  }

  private withUserAddress<T extends { addressLine2: string | null }>(provider: T, user: User): T & { fullName: string; addressLine2: string } {
    const calculatedAddress = `UNBOX ${user.code}`;
    return {
      ...provider,
      fullName: `${user.code} ${user.fullName}`,
      addressLine2: provider.addressLine2 
        ? `${provider.addressLine2} ${calculatedAddress}` 
        : calculatedAddress,
    };
  }

  async findAll(params: ProviderListDto, user: User) {
    const where: Prisma.ProviderWhereInput = {}

    if (params.search)
      where.name = { contains: params.search, mode: 'insensitive' }

    const result = await paginate({
      model: this.prisma.provider,
      page: params.page,
      limit: params.limit,
      where,
    })

    return {
      ...result,
      data: result.data.map((provider) => this.withUserAddress(provider, user)),
    };
  }

  async findOne(id: string, user: User) {
    const provider = await this.prisma.provider.findUnique({
      where: { id }
    })

    if (!provider) throw new NotFoundException("Provider not found")

    return this.withUserAddress(provider, user);
  }

  async update(id: string, updateProviderDto: UpdateProviderDto, user: User) {
    await this.findOne(id, user)

    const result = await this.prisma.provider.update({
      where: {id},
      data: updateProviderDto
    })

    await this.prisma.providerFeeChange.create({
      data: {
        providerId: result.id,
        userId: user.id,
        extraFee: result.extraFee,
        normalFee: result.normalFee,
      }
    })

    return result;
  }

  async getChanges(params: PaginationDto) {
    return paginate({
      model: this.prisma.providerFeeChange,
      page: params.page,
      limit: params.limit,
      include: {
        provider: true,
        user: true,
      }
    })
  }
}
