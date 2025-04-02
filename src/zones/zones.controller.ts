import { Controller, Get, Param } from '@nestjs/common';
import { ZonesService } from './zones.service';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Zone } from './models/zone.model';
import { City } from './models/city.model';
import { Neighborhood } from './models/neighborhood.model';

@Controller('zones')
@ApiTags('Zones')
@ApiBearerAuth('access-token')
export class ZonesController {
  constructor(private readonly zonesService: ZonesService) {}

  @Get()
  @ApiOkResponse({ type: [Zone] })
  findAll() {
    return this.zonesService.getZones();
  }

  @Get(':id/cities')
  @ApiOkResponse({ type: [City] })
  findCitiesByZone(@Param('id') id: string) {
    return this.zonesService.getZoneCities(id);
  }

  @Get('city/:id/neighborhoods')
  @ApiOkResponse({ type: [Neighborhood] })
  findNeighborhoodsByCity(@Param('id') id: string) {
    return this.zonesService.getCityNeighborhoods(id);
  }
}
