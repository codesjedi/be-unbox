import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';

import { Setting, User } from '@prisma/client';

@Injectable()
export class SettingsRepository {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.globalSetting.findMany({
      where: {
        key: {
          notIn: ['MIN_WEIGHT', 'DEFAULT_ROLE'],
        },
      },
    });
  }

  async getChanges() {
    return this.prisma.globalSettingChanges.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            lastName: true,
            code: true,
          },
        },
      },
      orderBy: {
        changedAt: 'desc',
      },
    });
  }

  async getSetting(key: Setting) {
    return this.prisma.globalSetting.findFirst({
      where: { key },
    });
  }

  async updateExchange(key: Setting, value: string, user: User) {
    const currentValue = await this.getSetting(key);

    const exchange = await this.prisma.globalSetting.update({
      where: { key },
      data: {
        value,
        changes: {
          create: {
            oldValue: currentValue?.value || '',
            newValue: value,
            changedBy: user.id,
          },
        },
      },
    });

    await this.prisma.package.updateMany({
      where: { status: { in: ['IN_PROVIDER', 'IN_TRANSIT', 'PROCESSING'] } },
      data: { exchange: +value },
    });

    return exchange;
  }

  async updateSetting(key: Setting, value: string, user: User) {
    const currentValue = await this.getSetting(key);

    return this.prisma.globalSetting.upsert({
      where: { key },
      update: {
        value,
        changes: {
          create: {
            oldValue: currentValue?.value || '',
            newValue: value,
            changedBy: user.id,
          },
        },
      },
      create: {
        key,
        value,
        changes: {
          create: {
            oldValue: '',
            newValue: value,
            changedBy: user.id,
          },
        },
      },
    });
  }

  async getHolidays() {
    return this.prisma.holiday.findMany({
      orderBy: {
        date: 'asc',
      },
    });
  }

  async createHoliday(date: Date, name: string) {
    // Convertir a Date object si no lo es
    const holidayDate = new Date(date);
    
    // Verificar si ya existe un holiday en esa fecha
    const existing = await this.prisma.holiday.findUnique({
      where: { date: holidayDate },
    });

    if (existing) {
      throw new Error('Ya existe un día festivo en esta fecha');
    }

    return this.prisma.holiday.create({
      data: {
        date: holidayDate,
        name,
      },
    });
  }

  async updateHoliday(id: string, date?: Date, name?: string) {
    // Verificar que el holiday existe
    const holiday = await this.prisma.holiday.findUnique({
      where: { id },
    });

    if (!holiday) {
      throw new Error('Holiday no encontrado');
    }

    // Si se está actualizando la fecha, verificar que no exista otro holiday en esa fecha
    if (date) {
      // Convertir ambas fechas a Date objects si no lo son
      const newDate = new Date(date);
      const existingDate = new Date(holiday.date);
      
      // Comparar solo las fechas (sin hora)
      const newDateStr = newDate.toISOString().split('T')[0];
      const existingDateStr = existingDate.toISOString().split('T')[0];
      
      if (newDateStr !== existingDateStr) {
        const existing = await this.prisma.holiday.findUnique({
          where: { date: newDate },
        });

        if (existing) {
          throw new Error('Ya existe un día festivo en esta fecha');
        }
      }
    }

    return this.prisma.holiday.update({
      where: { id },
      data: {
        ...(date && { date: new Date(date) }),
        ...(name && { name }),
      },
    });
  }

  async deleteHoliday(id: string) {
    // Verificar que el holiday existe
    const holiday = await this.prisma.holiday.findUnique({
      where: { id },
    });

    if (!holiday) {
      throw new Error('Holiday no encontrado');
    }

    return this.prisma.holiday.delete({
      where: { id },
    });
  }
}
