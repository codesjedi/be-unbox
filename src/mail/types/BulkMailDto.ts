import { ApiProperty } from '@nestjs/swagger';
import { availableTemplates } from '../mail.service';
import { PackageStates } from '@prisma/client';

export class BulkMailDto {
  @ApiProperty() subject: string;
  @ApiProperty() packageSegment: PackageStates;
  @ApiProperty() template: availableTemplates;
  @ApiProperty() context?: Record<string, any>;
}
