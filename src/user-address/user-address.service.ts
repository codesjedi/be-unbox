import { Injectable } from '@nestjs/common';
import { CreateUserAddressDto } from './dto/create-user-address.dto';
import { UpdateUserAddressDto } from './dto/update-user-address.dto';
import { UserAddressRepository } from './user-address.repository';

@Injectable()
export class UserAddressService {
  constructor(private userAddressRepository: UserAddressRepository) {}

  create(payload: CreateUserAddressDto) {
    return this.userAddressRepository.create(payload);
  }

  findAll(userId: string) {
    return this.userAddressRepository.findAll(userId);
  }

  findByUser(id: string) {
    return this.userAddressRepository.findByUser(id);
  }

  findOne(id: string) {
    return this.userAddressRepository.findOne(id);
  }

  update(id: string, payload: UpdateUserAddressDto) {
    return this.userAddressRepository.update(id, payload);
  }

  remove(id: string) {
    return this.userAddressRepository.remove(id);
  }
}
