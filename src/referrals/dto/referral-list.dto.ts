import { PaginationDto } from '@common/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export class ReferralListDto extends PaginationDto {
  @ApiProperty({
    required: false,
    example: 'expo',
  })
  @IsOptional()
  search?: string;

  @ApiProperty({
    required: false,
    example: 'name',
    enum: ['name', 'commissionPerKg', 'usersCount', 'createdAt'],
  })
  @IsOptional()
  @IsIn(['name', 'commissionPerKg', 'usersCount', 'createdAt'])
  sortBy?: 'name' | 'commissionPerKg' | 'usersCount' | 'createdAt' = 'name';

  @ApiProperty({
    required: false,
    example: 'asc',
    enum: ['asc', 'desc'],
  })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'asc';
}
