import { Injectable } from '@nestjs/common';
import { CreateUserFeeDto } from './dto/create-user-fee.dto';
import { UpdateUserFeeDto } from './dto/update-user-fee.dto';

import { UserFeesRepository } from './user-fees.repository';
import { User } from '@prisma/client';

@Injectable()
export class UserFeesService {
  constructor(private userFeesRepository: UserFeesRepository) {}

  create(payload: CreateUserFeeDto, user: User) {
    return this.userFeesRepository.create(payload, user);
  }

  findAll(userId?: string) {
    return this.userFeesRepository.findAll(userId);
  }

  findOne(id: string) {
    return this.userFeesRepository.findOne(id);
  }

  update(id: string, payload: UpdateUserFeeDto) {
    return this.userFeesRepository.update(id, payload);
  }

  remove(id: string) {
    return this.userFeesRepository.remove(id);
  }

  removeUserFees(userId: string) {
    return this.userFeesRepository.removeUserFees(userId);
  }
}
