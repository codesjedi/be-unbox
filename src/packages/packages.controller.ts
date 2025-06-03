import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  Query,
} from '@nestjs/common';
import { PackagesService } from './packages.service';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PackageListDto } from './dto/package-list.dto';
import { PackageStates } from '@prisma/client';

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
  findAll(
    @Query('state') state: PackageStates,
    @Query('from') from: Date,
    @Query('to') to: Date,
  ) {
    return this.packagesService.findAll(from, to, state);
  }

  @Get('summary')
  @ApiResponse({ status: 200, type: [PackageListDto] })
  summary(
    @Query('state') state: PackageStates,
    @Query('from') from: Date,
    @Query('to') to: Date,
  ) {
    return this.packagesService.summary(from, to, state);
  }

  @Get(':id')
  @ApiResponse({ status: 200, type: PackageListDto })
  findOne(@Param('id') id: string) {
    return this.packagesService.findOne(id);
  }

  @Put('change-state')
  @ApiResponse({ status: 200, type: PackageListDto })
  changeState(
    @Body('packages') packagesIds: string[],
    @Body('state') state: PackageStates,
  ) {
    return this.packagesService.changeState(packagesIds, state);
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
