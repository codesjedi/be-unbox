import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
} from '@nestjs/common';
import { PackagesService } from './packages.service';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PackageListDto } from './dto/package-list.dto';

@Controller('packages')
@ApiBearerAuth('access-token')
@ApiTags('Packages')
export class PackagesController {
  constructor(private readonly packagesService: PackagesService) {}

  @Post()
  @ApiResponse({ status: 201, type: PackageListDto })
  create(@Body() payload: CreatePackageDto) {
    return this.packagesService.create(payload);
  }

  @Get()
  @ApiResponse({ status: 200, type: [PackageListDto] })
  findAll() {
    return this.packagesService.findAll();
  }

  @Get(':id')
  @ApiResponse({ status: 200, type: PackageListDto })
  findOne(@Param('id') id: string) {
    return this.packagesService.findOne(id);
  }

  @Put(':id')
  @ApiResponse({ status: 200, type: PackageListDto })
  update(@Param('id') id: string, @Body() payload: UpdatePackageDto) {
    return this.packagesService.update(id, payload);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.packagesService.remove(id);
  }
}
