import { PartialType } from '@nestjs/swagger';
import { CreatePackageAdditionalCostDto } from './create-package-additional-cost.dto';

export class UpdatePackageAdditionalCostDto extends PartialType(CreatePackageAdditionalCostDto) {}
