import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Put,
  Request,
} from '@nestjs/common';
import { PackageAdditionalCostsService } from './package-additional-costs.service';
import { CreatePackageAdditionalCostDto } from './dto/create-package-additional-cost.dto';
import { UpdatePackageAdditionalCostDto } from './dto/update-package-additional-cost.dto';
import { User } from '@prisma/client';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { Permissions } from 'src/auth/types/permissions.enum';

@Controller('package-additional-costs')
export class PackageAdditionalCostsController {
  constructor(
    private readonly packageAdditionalCostsService: PackageAdditionalCostsService,
  ) {}

  @Post()
  @RequirePermissions(Permissions.PACKAGE_ADD_ADDITIONAL_COST)
  create(
    @Body() createPackageAdditionalCostDto: CreatePackageAdditionalCostDto,
    @Request() req: Request & { user: User },
  ) {
    return this.packageAdditionalCostsService.create(
      createPackageAdditionalCostDto,
      req.user,
    );
  }

  @Get('package/:id')
  @RequirePermissions(Permissions.PACKAGE_GET)
  findByPackage(@Param('id') packageId: string) {
    return this.packageAdditionalCostsService.findByPackage(packageId);
  }

  @Put(':id')
  @RequirePermissions(Permissions.PACKAGE_ADD_ADDITIONAL_COST)
  update(
    @Param('id') id: string,
    @Body() updatePackageAdditionalCostDto: UpdatePackageAdditionalCostDto,
  ) {
    return this.packageAdditionalCostsService.update(id, updatePackageAdditionalCostDto);
  }

  @Delete(':id')
  @RequirePermissions(Permissions.PACKAGE_ADD_ADDITIONAL_COST)
  remove(
    @Param('id') id: string,
    @Request() req: Request & { user: User },
  ) {
    return this.packageAdditionalCostsService.remove(id, req.user);
  }

  @Put(':id/restore')
  @RequirePermissions(Permissions.PACKAGE_ADD_ADDITIONAL_COST)
  restore(@Param('id') id: string) {
    return this.packageAdditionalCostsService.restore(id);
  }
}
