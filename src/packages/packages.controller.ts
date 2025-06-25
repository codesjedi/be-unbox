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
import { PackageListResponse } from './dto/package-list.response';
import { PackageStates } from '@prisma/client';
import { PackageListDto } from './dto/package-list.dto';
import { PaginatedResponse } from '@common/dtos/paginated.response';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';

@Controller('packages')
@ApiBearerAuth('access-token')
@ApiTags('Packages')
export class PackagesController {
  constructor(private readonly packagesService: PackagesService) {}

  @Post()
  @RequirePermissions(P.PACKAGE_CREATE)
  @ApiResponse({ status: 201, type: PackageListResponse })
  create(@Body() payload: CreatePackageDto) {
    return this.packagesService.create(payload);
  }

  @Get()
  // TODO implement owner based access if user doesnt have PACKAGE_GET permission
  @ApiResponse({ status: 200, type: PaginatedResponse<PackageListResponse> })
  findAll(@Query() params: PackageListDto) {
    return this.packagesService.findAll(params);
  }

  @Get('summary')
  // TODO implement owner based access if user doesnt have PACKAGE_GET permission
  @ApiResponse({ status: 200, type: [PackageListResponse] })
  summary(@Query() params: PackageListDto) {
    return this.packagesService.summary(params);
  }

  @Get(':id')
  // TODO implement owner based access if user doesnt have PACKAGE_GET permission
  @ApiResponse({ status: 200, type: PackageListResponse })
  findOne(@Param('id') id: string) {
    return this.packagesService.findOne(id);
  }

  @Put('change-state')
  @RequirePermissions(P.PACKAGE_UPDATE_STATE)
  @ApiResponse({ status: 200, type: PackageListResponse })
  changeState(
    @Body('packages') packagesIds: string[],
    @Body('state') state: PackageStates,
  ) {
    return this.packagesService.changeState(packagesIds, state);
  }

  @Put(':id')
  @RequirePermissions(P.PACKAGE_UPDATE)
  @ApiResponse({ status: 200, type: PackageListResponse })
  update(@Param('id') id: string, @Body() payload: UpdatePackageDto) {
    return this.packagesService.update(id, payload);
  }
}
