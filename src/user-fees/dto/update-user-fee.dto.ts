import { PartialType } from '@nestjs/swagger';
import { CreateUserFeeDto } from './create-user-fee.dto';

export class UpdateUserFeeDto extends PartialType(CreateUserFeeDto) {}
