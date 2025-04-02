import { Injectable } from '@nestjs/common';

import { UserAddressService } from 'src/user-address/user-address.service';
import {
  CreateAddressFromProfile,
  UpdateAddressFromProfileDto,
} from '../dto/address.types';

@Injectable({})
export class ProfileAddressesService {
  constructor(private userAddressService: UserAddressService) {}

  getById(addressId: string) {
    return this.userAddressService.findOne(addressId);
  }

  get(userId: string) {
    return this.userAddressService.findByUser(userId);
  }

  create(payload: CreateAddressFromProfile, userId: string) {
    return this.userAddressService.create({ ...payload, userId });
  }

  update(addressId: string, payload: UpdateAddressFromProfileDto) {
    return this.userAddressService.update(addressId, payload);
  }

  remove(addressId: string) {
    return this.userAddressService.remove(addressId);
  }
}
