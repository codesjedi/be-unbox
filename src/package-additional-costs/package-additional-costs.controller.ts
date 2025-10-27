import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  Request,
} from '@nestjs/common';
import { PackageAdditionalCostsService } from './package-additional-costs.service';
import { CreatePackageAdditionalCostDto } from './dto/create-package-additional-cost.dto';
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

  @Delete(':id')
  @RequirePermissions(Permissions.PACKAGE_ADD_ADDITIONAL_COST)
  remove(@Param('id') id: string) {
    return this.packageAdditionalCostsService.remove(id);
  }
}
