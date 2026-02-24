import { Injectable } from '@nestjs/common';
import { CommissionCurrency, User } from '@prisma/client';
import { CommissionsRepository } from './commissions.repository';
import { CommissionsListDto } from './dto/commissions-list.dto';
import { GenerateLiquidationsDto } from './dto/generate-liquidations.dto';
import { PayLiquidationDto } from './dto/pay-liquidation.dto';
import { RatesListDto } from './dto/rates-list.dto';
import { CreateRateDto } from './dto/create-rate.dto';
import { UpdateRateDto } from './dto/update-rate.dto';

@Injectable()
export class CommissionsService {
  constructor(private commissionsRepository: CommissionsRepository) {}

  findAll(params: CommissionsListDto) {
    return this.commissionsRepository.findAll(params);
  }

  findMonthDetail(month: string, referralId: string) {
    return this.commissionsRepository.findMonthDetail(month, referralId);
  }

  generateLiquidations(payload: GenerateLiquidationsDto, user: User) {
    return this.commissionsRepository.generateLiquidations(
      payload.month,
      user,
      payload.referralId,
    );
  }

  payLiquidation(id: string, payload: PayLiquidationDto, user: User) {
    return this.commissionsRepository.payLiquidation(id, payload.notes, user);
  }

  getRates(params: RatesListDto) {
    return this.commissionsRepository.getRates(params);
  }

  createRate(payload: CreateRateDto, user: User) {
    return this.commissionsRepository.createRate(payload, user);
  }

  updateRate(id: string, payload: UpdateRateDto) {
    return this.commissionsRepository.updateRate(id, payload);
  }

  async resolveCommissionRate(referralId: string, at: Date) {
    const rate = await this.commissionsRepository.resolveRate(referralId, at);
    if (rate) {
      return {
        referralId,
        ratePerKg: rate.commissionPerKg,
        currency: rate.currency,
      };
    }

    return {
      referralId,
      ratePerKg: null,
      currency: CommissionCurrency.USD,
    };
  }
}
