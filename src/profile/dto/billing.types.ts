import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateUserBillingDto } from 'src/user-billing/dto/create-user-billing.dto';

export class CreateBillingFromProfileDto extends OmitType(
  CreateUserBillingDto,
  ['userId'],
) {}

export class UpdateBillingFromProfileDto extends PartialType(
  CreateBillingFromProfileDto,
) {}
