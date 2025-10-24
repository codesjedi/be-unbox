import { PackageAdditionalCost } from "../model/package-additional-cost.model";
import { OmitType } from "@nestjs/swagger";

export class CreatePackageAdditionalCostDto extends OmitType(PackageAdditionalCost, ['createdBy', 'updatedAt', 'createdAt', 'id', 'exchange']) {}
