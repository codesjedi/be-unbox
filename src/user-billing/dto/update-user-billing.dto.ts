import { PartialType } from '@nestjs/swagger';
import { CreateUserBillingDto } from './create-user-billing.dto';

export class UpdateUserBillingDto extends PartialType(CreateUserBillingDto) {}
