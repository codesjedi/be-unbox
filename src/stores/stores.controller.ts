import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
} from '@nestjs/common';
import { StoresService } from './stores.service';
import { CreateStoreDto } from './dto/create-store.dto';
import { UpdateStoreDto } from './dto/update-store.dto';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Store } from './models/store.model';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';

@Controller('stores')
@ApiTags('Stores')
@ApiBearerAuth('access-token')
export class StoresController {
  constructor(private readonly storesService: StoresService) {}

  @Post()
  @RequirePermissions(P.STORE_CREATE)
  @ApiResponse({ status: 201, type: Store })
  create(@Body() payload: CreateStoreDto) {
    return this.storesService.create(payload);
  }

  @Get()
  @RequirePermissions(P.STORE_GET)
  @ApiResponse({ status: 200, type: [Store] })
  findAll() {
    return this.storesService.findAll();
  }

  @Get(':id')
  @RequirePermissions(P.STORE_GET)
  @ApiResponse({ status: 200, type: Store })
  findOne(@Param('id') id: string) {
    return this.storesService.findOne(id);
  }

  @Put(':id')
  @RequirePermissions(P.STORE_UPDATE)
  @ApiResponse({ status: 200, type: Store })
  update(@Param('id') id: string, @Body() payload: UpdateStoreDto) {
    return this.storesService.update(id, payload);
  }

  @Delete(':id')
  @RequirePermissions(P.STORE_DELETE)
  remove(@Param('id') id: string) {
    return this.storesService.remove(id);
  }
}
