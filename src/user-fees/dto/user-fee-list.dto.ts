import { ApiProperty, OmitType } from '@nestjs/swagger';
import { UserFee } from '../models/user-fee.model';

export class UserFeeListDto extends OmitType(UserFee, ['creator', 'user']) {}

export class UserFeeListParams {
  @ApiProperty({ required: false })
  userId: string
}
