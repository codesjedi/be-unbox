import { Controller, Get, Post, Body, Param, Delete, Request } from '@nestjs/common';
import { PackageAdditionalCostsService } from './package-additional-costs.service';
import { CreatePackageAdditionalCostDto } from './dto/create-package-additional-cost.dto';
import { User } from '@prisma/client';

@Controller('package-additional-costs')
export class PackageAdditionalCostsController {
  constructor(private readonly packageAdditionalCostsService: PackageAdditionalCostsService) {}

  @Post()
  create(
    @Body() createPackageAdditionalCostDto: CreatePackageAdditionalCostDto,
    @Request() req: Request & { user: User },
  ) {
    return this.packageAdditionalCostsService.create(createPackageAdditionalCostDto, req.user);
  }

  @Get('package/:id')
  findByPackage(
    @Param('id') packageId: string
  ) {
    return this.packageAdditionalCostsService.findByPackage(packageId);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.packageAdditionalCostsService.remove(id);
  }
}
