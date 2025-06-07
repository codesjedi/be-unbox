import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsInt, Min } from 'class-validator';

export class PaginationDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @ApiProperty({
    example: 1,
    required: true,
  })
  page?: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @ApiProperty({
    example: 10,
    required: true,
  })
  limit?: number = 10;
}
