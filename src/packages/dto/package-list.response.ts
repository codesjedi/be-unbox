import { OmitType } from '@nestjs/swagger';
import { Package } from '../models/package.model';

export class PackageListResponse extends OmitType(Package, ['user']) {}
