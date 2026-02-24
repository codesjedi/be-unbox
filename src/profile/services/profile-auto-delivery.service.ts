import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { UsersService } from 'src/users/users.service';
import {
  AutoDeliverySettingsDto,
  AutoDeliverySettingsResponseDto,
} from '../dto/auto-delivery.types';

@Injectable()
export class ProfileAutoDeliveryService {
  constructor(private usersService: UsersService) {}

  async get(user: User): Promise<AutoDeliverySettingsResponseDto> {
    const profile = await this.usersService.findOne(user.id);
    return {
      autoDeliveryEnabled: profile.autoDeliveryEnabled,
      autoDeliveryAddressId: profile.autoDeliveryAddressId,
      autoDeliveryScheduleStartHour: profile.autoDeliveryScheduleStartHour,
      autoDeliveryScheduleEndHour: profile.autoDeliveryScheduleEndHour,
    };
  }

  async update(user: User, payload: AutoDeliverySettingsDto) {
    const updated = await this.usersService.update(user.id, payload);

    return {
      autoDeliveryEnabled: updated.autoDeliveryEnabled,
      autoDeliveryAddressId: updated.autoDeliveryAddressId,
      autoDeliveryScheduleStartHour: updated.autoDeliveryScheduleStartHour,
      autoDeliveryScheduleEndHour: updated.autoDeliveryScheduleEndHour,
    };
  }
}
