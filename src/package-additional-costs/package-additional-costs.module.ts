import { Module } from '@nestjs/common';
import { PackageAdditionalCostsService } from './package-additional-costs.service';
import { PackageAdditionalCostsController } from './package-additional-costs.controller';
import { PackageAdditionalCostsRepository } from './package-additional-costs.repository';

@Module({
  controllers: [PackageAdditionalCostsController],
  providers: [PackageAdditionalCostsRepository, PackageAdditionalCostsService],
})
export class PackageAdditionalCostsModule {}
