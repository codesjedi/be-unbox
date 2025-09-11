import { Injectable } from '@nestjs/common';
import { ZonesRepository } from './zones.repository';
import { CitiesListDto } from './dtos/cities-list.dto';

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

  getCities(params: CitiesListDto) {
    return this.zonesRepository.getCities(params);
  }
}
