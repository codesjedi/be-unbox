import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Query,
  Request,
  Delete,
} from '@nestjs/common';
import { PackagesService } from './packages.service';
import { CreatePackageDto } from './dto/create-package.dto';
import { UpdatePackageDto } from './dto/update-package.dto';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PackageListResponse } from './dto/package-list.response';
import { PackageStates, User } from '@prisma/client';
import { PackageListDto } from './dto/package-list.dto';
import { PaginatedResponse } from '@common/dtos/paginated.response';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { getTransitionsMap } from './utils/package-states-transitions';

@Controller('packages')
@ApiBearerAuth('access-token')
@ApiTags('Packages')
export class PackagesController {
  constructor(private readonly packagesService: PackagesService) { }

  @Get('transitions')
  @ApiResponse({
    status: 200,
    description: 'Mapa de transiciones de estado permitidas para paquetes',
  })
  getTransitions() {
    return getTransitionsMap();
  }

  @Post()
  @RequirePermissions(P.PACKAGE_CREATE)
  @ApiResponse({ status: 201, type: PackageListResponse })
  create(@Body() payload: CreatePackageDto, @Request() req: { user: User }) {
    return this.packagesService.create(payload, req.user);
  }

  @Get()
  @ApiResponse({ status: 200, type: PaginatedResponse<PackageListResponse> })
  findAll(@Query() params: PackageListDto, @Request() req: { user: User }) {
    return this.packagesService.findAll(params, req.user);
  }

  @Get('summary')
  @ApiResponse({ status: 200, type: [PackageListResponse] })
  summary(@Query() params: PackageListDto, @Request() req: { user: User }) {
    return this.packagesService.summary(params, req.user);
  }

  @Get('user/in-deposit')
  @ApiResponse({ status: 200, type: [PackageListResponse] })
  getUserInDepositPackages(@Request() req: { user: User }) {
    return this.packagesService.userInDepositPackages(req.user);
  }

  @Get(':id')
  @Get(':id')
  @ApiResponse({ status: 200, type: PackageListResponse })
  findOne(@Param('id') id: string, @Request() req: { user: User }) {
    return this.packagesService.findOne(id, req.user);
  }

  @Get(':id/helga-audits')
  @RequirePermissions(P.PACKAGE_HELGA_AUDIT_GET)
  @ApiResponse({ status: 200, description: 'Helga webhook audit records for this package' })
  getHelgaAudits(@Param('id') id: string, @Request() req: { user: User }) {
    return this.packagesService.getHelgaAudits(id, req.user);
  }

  @Put('change-state')
  @RequirePermissions(P.PACKAGE_UPDATE_STATE)
  @ApiResponse({ status: 200, type: PackageListResponse })
  changeState(
    @Body('packages') packagesIds: string[],
    @Body('state') state: PackageStates,
    @Request() req: { user: User },
  ) {
    return this.packagesService.changeState(packagesIds, state, req.user);
  }

  @Put(':id')
  @RequirePermissions(P.PACKAGE_UPDATE)
  @ApiResponse({ status: 200, type: PackageListResponse })
  update(
    @Param('id') id: string,
    @Body() payload: UpdatePackageDto,
    @Request() req: { user: User },
  ) {
    return this.packagesService.update(id, payload, req.user);
  }

  @Delete(':id')
  @RequirePermissions(P.PACKAGE_DELETE)
  delete(@Param('id') id: string, @Request() req: { user: User }) {
    return this.packagesService.remove(id, req.user)
  }

}
