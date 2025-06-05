import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsUUID } from 'class-validator';

export class GenerateInvoiceDto {
  @ApiProperty({
    description: 'Billing data uuid',
    example: 'f22a70de-1384-437a-b16f-9ae97a72b4ad',
  })
  @IsUUID()
  billingId: string;

  @ApiProperty({
    description: 'Array of packages ids',
    example: [
      'b0c4bb07-9df4-49ee-a9cd-438cf3391abc',
      '617b116b-8fab-4fe4-84d2-61c520693a85',
      'cb90f3ce-5db5-418d-b9e5-b8549b44fcb1',
    ],
  })
  @IsArray()
  packages: string[];
}
