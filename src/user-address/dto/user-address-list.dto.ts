import { ApiProperty, OmitType } from '@nestjs/swagger';
import { UserAddress } from '../model/user-address.model';
import { IsString, IsUUID } from 'class-validator';

class DetailedAddress {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  id: string;

  @ApiProperty({ example: 'My home' })
  @IsString()
  name: string;
}

export class UserAddressListDto extends UserAddress {
  @ApiProperty({ type: DetailedAddress })
  zone: DetailedAddress;
  @ApiProperty({ type: DetailedAddress })
  city: DetailedAddress;
  @ApiProperty({ type: DetailedAddress })
  neighborhood: DetailedAddress;
}
