import { Injectable } from '@nestjs/common';
import { ZonesRepository } from './zones.repository';

@Injectable()
export class ZonesService {
  constructor(private zonesRepository: ZonesRepository) {}

  getZones() {
    return this.zonesRepository.getZones();
  }

  getZoneCities(zoneId: string) {
    return this.zonesRepository.getZoneCities(zoneId);
  }

  getCityNeighborhoods(cityId: string) {
    return this.zonesRepository.getCityNeighborhoods(cityId);
  }
}
