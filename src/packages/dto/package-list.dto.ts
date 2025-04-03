import { OmitType } from '@nestjs/swagger';
import { Package } from '../models/package.model';

export class PackageListDto extends OmitType(Package, ['user']) {}
