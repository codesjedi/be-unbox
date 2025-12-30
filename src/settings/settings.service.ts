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
