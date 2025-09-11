import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { CitiesListDto } from './dtos/cities-list.dto';
import { Prisma } from '@prisma/client';
import { paginate } from '@common/utils/pagination.util';

@Injectable()
export class ZonesRepository {
  constructor(private prisma: PrismaService) {}

  getZones() {
    return this.prisma.zone.findMany();
  }

  getZoneCities(zoneId: string) {
    return this.prisma.city.findMany({
      where: { zoneId },
    });
  }

  getCityNeighborhoods(cityId: string) {
    return this.prisma.neighborhood.findMany({
      where: { cityId },
    });
  }

  getCities(params: CitiesListDto) {
    const where: Prisma.CityWhereInput = {};

    if (params.search)
      where.name = {
        contains: params.search,
        mode: 'insensitive',
      };

    return paginate({
      model: this.prisma.city,
      where,
      orderBy: { name: 'asc' },
    });
  }
}
