import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateUserAddressDto } from 'src/user-address/dto/create-user-address.dto';

export class CreateAddressFromProfile extends OmitType(CreateUserAddressDto, [
  'userId',
]) {}

export class UpdateAddressFromProfileDto extends PartialType(
  CreateAddressFromProfile,
) {}
