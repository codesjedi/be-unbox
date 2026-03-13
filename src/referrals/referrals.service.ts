import { Injectable } from '@nestjs/common';
import { CreateReferralDto } from './dto/create-referral.dto';
import { ReferralListDto } from './dto/referral-list.dto';
import { ReferralUsersListDto } from './dto/referral-users-list.dto';
import { UpdateReferralDto } from './dto/update-referral.dto';
import { ReferralsRepository } from './referrals.repository';

@Injectable()
export class ReferralsService {
  constructor(private referralsRepository: ReferralsRepository) {}

  create(payload: CreateReferralDto) {
    return this.referralsRepository.create(payload);
  }

  findAll(params: ReferralListDto) {
    return this.referralsRepository.findAll(params);
  }

  findPublicAll() {
    return this.referralsRepository.findPublicAll();
  }

  findUsers(id: string, params: ReferralUsersListDto) {
    return this.referralsRepository.findUsers(id, params);
  }

  findOne(id: string) {
    return this.referralsRepository.findOne(id);
  }

  update(id: string, payload: UpdateReferralDto) {
    return this.referralsRepository.update(id, payload);
  }

  remove(id: string) {
    return this.referralsRepository.remove(id);
  }
}
