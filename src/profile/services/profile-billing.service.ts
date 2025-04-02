import { Injectable, Scope } from '@nestjs/common';
import { UserBillingService } from 'src/user-billing/user-billing.service';
import {
  CreateBillingFromProfileDto,
  UpdateBillingFromProfileDto,
} from '../dto/billing.types';

@Injectable({})
export class ProfileBillingService {
  constructor(private userBillingService: UserBillingService) {}

  getUserBillingById(id: string) {
    return this.userBillingService.findOne(id);
  }

  getUserBillings(userId: string) {
    return this.userBillingService.findByUser(userId);
  }

  createBilling(payload: CreateBillingFromProfileDto, userId: string) {
    return this.userBillingService.create({ ...payload, userId });
  }

  updateBilling(billingId: string, payload: UpdateBillingFromProfileDto) {
    return this.userBillingService.update(billingId, payload);
  }

  removeUserBilling(billingId: string) {
    return this.userBillingService.remove(billingId);
  }
}
