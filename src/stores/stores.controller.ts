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

@Controller('stores')
@ApiTags('Stores')
@ApiBearerAuth('access-token')
export class StoresController {
  constructor(private readonly storesService: StoresService) {}

  @Post()
  @ApiResponse({ status: 201, type: Store })
  create(@Body() payload: CreateStoreDto) {
    return this.storesService.create(payload);
  }

  @Get()
  @ApiResponse({ status: 200, type: [Store] })
  findAll() {
    return this.storesService.findAll();
  }

  @Get(':id')
  @ApiResponse({ status: 200, type: Store })
  findOne(@Param('id') id: string) {
    return this.storesService.findOne(id);
  }

  @Put(':id')
  @ApiResponse({ status: 200, type: Store })
  update(@Param('id') id: string, @Body() payload: UpdateStoreDto) {
    return this.storesService.update(id, payload);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.storesService.remove(id);
  }
}
