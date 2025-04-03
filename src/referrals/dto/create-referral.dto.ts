import { OmitType } from '@nestjs/swagger';
import { Referral } from '../models/referral.model';

export class CreateReferralDto extends OmitType(Referral, [
  'id',
  'createdAt',
  'updatedAt',
]) {}
