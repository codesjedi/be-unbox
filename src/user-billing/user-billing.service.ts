import { Injectable } from '@nestjs/common';
import { CreateUserBillingDto } from './dto/create-user-billing.dto';
import { UpdateUserBillingDto } from './dto/update-user-billing.dto';
import { UserBillingRepository } from './user-billing.repository';

@Injectable()
export class UserBillingService {
  constructor(private billingRepository: UserBillingRepository) {}

  create(payload: CreateUserBillingDto) {
    return this.billingRepository.create(payload);
  }

  findAll(userId?: string) {
    return this.billingRepository.findAll(userId);
  }

  findByUser(userId: string) {
    return this.billingRepository.findByUser(userId);
  }

  findOne(id: string) {
    return this.billingRepository.findOne(id);
  }

  update(id: string, payload: UpdateUserBillingDto) {
    return this.billingRepository.update(id, payload);
  }

  remove(id: string) {
    return this.billingRepository.remove(id);
  }
}
