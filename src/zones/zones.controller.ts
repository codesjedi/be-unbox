import { Controller, Get, Param, Query } from '@nestjs/common';
import { ZonesService } from './zones.service';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Zone } from './models/zone.model';
import { City } from './models/city.model';
import { Neighborhood } from './models/neighborhood.model';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';
import { CitiesListDto } from './dtos/cities-list.dto';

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

  @Get('cities')
  @IsPublicApi()
  @ApiOkResponse({ type: [City] })
  findAllCities(@Query() params: CitiesListDto) {
    return this.zonesService.getCities(params);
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
