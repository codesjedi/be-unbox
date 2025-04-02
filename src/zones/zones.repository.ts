import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';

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
}
