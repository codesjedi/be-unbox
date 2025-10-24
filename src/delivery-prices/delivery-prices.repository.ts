import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateDeliveryPriceDto } from './dto/create-delivery-price.dto';
import { UpdateDeliveryPriceDto } from './dto/update-delivery-price.dto';
import { PrismaService } from '@db/prisma/prisma.service';
import { DeliveryPriceListDto } from './dto/delivery-price-list.dto';
import { paginate } from '@common/utils/pagination.util';
import { Prisma } from '@prisma/client';

@Injectable()
export class DeliveryPricesRepository {
  constructor(private prisma: PrismaService) { }

  async create(createDeliveryPriceDto: CreateDeliveryPriceDto) {
    const existing = await this.prisma.providerZonePrice.findFirst({
      where: {
        providerId: createDeliveryPriceDto.providerId,
        cityId: createDeliveryPriceDto.cityId
      }
    })

    if (existing) throw new BadRequestException("Already exists a price with given provider and city")

    return this.prisma.providerZonePrice.create({ data: createDeliveryPriceDto })
  }

  findAll(params: DeliveryPriceListDto) {
    const where: Prisma.ProviderZonePriceWhereInput = {};

    if (params.search)
      where.OR = [
        { city: { name: { contains: params.search, mode: 'insensitive' } } },
        { provider: { name: { contains: params.search, mode: 'insensitive' } } },
      ]

    if (params.providerId)
      where.providerId = params.providerId;

    return paginate({
      model: this.prisma.providerZonePrice,
      page: params.page,
      limit: params.limit,
      include: {
        provider: true,
        city: true,
      },
      where,
    })
  }

  async findProviders() {
    return this.prisma.deliveryProvider.findMany();
  }

  async findOne(id: string) {
    const price = await this.prisma.providerZonePrice.findUnique({
      where: { id }
    })

    if (!price) throw new NotFoundException("Delivery price not found")
    return price;
  }

  async update(id: string, updateDeliveryPriceDto: UpdateDeliveryPriceDto) {
    await this.findOne(id);

    return this.prisma.providerZonePrice.update({
      where: { id },
      data: updateDeliveryPriceDto,
    })
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.providerZonePrice.delete({
      where: { id },
    })
  }
}
