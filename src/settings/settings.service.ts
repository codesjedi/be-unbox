import { BadRequestException, Injectable } from '@nestjs/common';
import { SettingsRepository } from './settings.repository';
import { User, Setting } from '@prisma/client';

@Injectable()
export class SettingsService {
  constructor(private settingsRepository: SettingsRepository) {}

  findAll() {
    return this.settingsRepository.findAll();
  }

  getChanges() {
    return this.settingsRepository.getChanges();
  }

  getExchange() {
    return this.settingsRepository.getSetting(Setting.EXCHANGE);
  }

  getMinWeight() {
    return this.settingsRepository.getSetting(Setting.MIN_WEIGHT);
  }

  getStandardFee() {
    return this.settingsRepository.getSetting(Setting.STANDARD_FEE);
  }

  getExtraFee() {
    return this.settingsRepository.getSetting(Setting.STANDARD_FEE_CARD);
  }

  getInactiveCustomerDaysThreshold() {
    return this.settingsRepository.getSetting(
      'INACTIVE_CUSTOMER_DAYS_THRESHOLD' as Setting,
    );
  }

  getInactiveCustomerTemplateSlug() {
    return this.settingsRepository.getSetting(
      'INACTIVE_CUSTOMER_TEMPLATE_SLUG' as Setting,
    );
  }

  updateExchange(value: string, user: User) {
    if (isNaN(parseFloat(value)))
      throw new BadRequestException('Invalid value: must be a number');

    return this.settingsRepository.updateExchange(
      Setting.EXCHANGE,
      value,
      user,
    );
  }

  updateStandardFee(value: string, user: User) {
    if (isNaN(parseFloat(value)))
      throw new BadRequestException('Invalid value: must be a number');

    return this.settingsRepository.updateExchange(
      Setting.STANDARD_FEE,
      value,
      user,
    );
  }

  updateExtraFee(value: string, user: User) {
    if (isNaN(parseFloat(value)))
      throw new BadRequestException('Invalid value: must be a number');

    return this.settingsRepository.updateExchange(
      Setting.STANDARD_FEE_CARD,
      value,
      user,
    );
  }

  updateInactiveCustomerDaysThreshold(value: string, user: User) {
    const parsed = parseInt(value, 10);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new BadRequestException(
        'Invalid value: must be a positive integer',
      );
    }

    return this.settingsRepository.updateSetting(
      'INACTIVE_CUSTOMER_DAYS_THRESHOLD' as Setting,
      parsed.toString(),
      user,
    );
  }

  updateInactiveCustomerTemplateSlug(value: string, user: User) {
    if (!value?.trim()) {
      throw new BadRequestException('Invalid value: template slug is required');
    }

    return this.settingsRepository.updateSetting(
      'INACTIVE_CUSTOMER_TEMPLATE_SLUG' as Setting,
      value.trim(),
      user,
    );
  }

  getHolidays() {
    return this.settingsRepository.getHolidays();
  }

  async createHoliday(date: Date, name: string) {
    try {
      return await this.settingsRepository.createHoliday(date, name);
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  async updateHoliday(id: string, date?: Date, name?: string) {
    try {
      return await this.settingsRepository.updateHoliday(id, date, name);
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  async deleteHoliday(id: string) {
    try {
      return await this.settingsRepository.deleteHoliday(id);
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }
}
