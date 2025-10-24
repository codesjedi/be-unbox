import { ApiProperty } from '@nestjs/swagger';
import { PackageStates } from '@prisma/client';

export class BulkMailDto {
  @ApiProperty() subject?: string;
  @ApiProperty() packageStatus: PackageStates;
  @ApiProperty() templateId: string;
}
