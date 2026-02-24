import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '@db/prisma/prisma.service';
import { HashService } from 'src/common/services/hash.service';
import { paginate } from '@common/utils/pagination.util';
import { UserListDto } from './dto/user-list.dto';
import { Prisma } from '@prisma/client';
import { endOfDay, startOfDay } from 'date-fns';
import { isValidTimeRange } from '@common/utils/business-days.util';

@Injectable()
export class UsersRepository {
  private readonly includeFields: Prisma.UserInclude = {
    referral: true,
    group: true,
    city: true,
    userAddresses: {
      select: {
        city: {
          select: {
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 1,
    },
    fees: {
      orderBy: {
        createdAt: 'desc',
      },
      take: 1,
    },
  };

  constructor(
    private prisma: PrismaService,
    private hashService: HashService,
  ) { }

  async findAll(params: UserListDto) {
    const where: Prisma.UserWhereInput = {};
    const { search, fee, groupId, active } = params;

    if (fee) where.feeType = fee;

    if (groupId) {
      where.groupId = groupId;
    }

    if (active !== undefined) {
      where.active = typeof active === 'string'
        ? active === 'true'
        : Boolean(active);
    }

    if (search)
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { document: { startsWith: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];

    return paginate({
      model: this.prisma.user,
      page: params.page,
      limit: params.limit,
      where,
      omit: {
        password: true,
        refreshToken: true,
        resetPasswordToken: true,
        resetPasswordExpires: true,
      },
      include: this.includeFields,
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  private normalizeFullName(name: string, lastName: string) {
    const fullNameWithAccents = `${name.trim()} ${lastName.trim()}`;
    const normalizedFullName = fullNameWithAccents
      .replace(/[áàâä]/gi, (match) =>
        match === match.toUpperCase() ? 'A' : 'a',
      )
      .replace(/[éèêë]/gi, (match) =>
        match === match.toUpperCase() ? 'E' : 'e',
      )
      .replace(/[íìîï]/gi, (match) =>
        match === match.toUpperCase() ? 'I' : 'i',
      )
      .replace(/[óòôö]/gi, (match) =>
        match === match.toUpperCase() ? 'O' : 'o',
      )
      .replace(/[úùûü]/gi, (match) =>
        match === match.toUpperCase() ? 'U' : 'u',
      );
    return normalizedFullName;
  }

  private validateAutoDeliveryTimeRange(
    startHour?: number | null,
    endHour?: number | null,
  ) {
    if (startHour == null || endHour == null) return;

    const isStartInt = Number.isInteger(startHour);
    const isEndInt = Number.isInteger(endHour);

    if (!isStartInt || !isEndInt || startHour < 0 || endHour > 23) {
      throw new BadRequestException(
        'Invalid auto delivery schedule: hours must be integers between 0 and 23',
      );
    }

    if (startHour >= endHour) {
      throw new BadRequestException(
        'Invalid auto delivery schedule: start hour must be less than end hour',
      );
    }

    // Reutiliza exactamente la misma regla horaria del módulo manual:
    // - Lunes a viernes: 09:00 - 18:00
    // - Sábados: 09:00 - 12:00
    // Se considera válida si existe al menos un día hábil donde el rango aplique.
    const weekday = new Date('2026-02-23T00:00:00.000Z'); // lunes
    const saturday = new Date('2026-02-28T00:00:00.000Z'); // sábado

    const weekdayStart = new Date(weekday);
    weekdayStart.setHours(startHour, 0, 0, 0);
    const weekdayEnd = new Date(weekday);
    weekdayEnd.setHours(endHour, 0, 0, 0);

    const saturdayStart = new Date(saturday);
    saturdayStart.setHours(startHour, 0, 0, 0);
    const saturdayEnd = new Date(saturday);
    saturdayEnd.setHours(endHour, 0, 0, 0);

    const weekdayValidation = isValidTimeRange(
      weekday,
      weekdayStart,
      weekdayEnd,
    );
    const saturdayValidation = isValidTimeRange(
      saturday,
      saturdayStart,
      saturdayEnd,
    );

    if (!weekdayValidation.valid && !saturdayValidation.valid) {
      throw new BadRequestException(
        weekdayValidation.error ||
          saturdayValidation.error ||
          'Invalid auto delivery schedule',
      );
    }
  }

  private async validateAutoDeliveryAddressOwnership(
    userId: string,
    autoDeliveryAddressId?: string | null,
  ) {
    if (!autoDeliveryAddressId) return;

    const address = await this.prisma.userAddress.findFirst({
      where: {
        id: autoDeliveryAddressId,
        userId,
        active: true,
      },
      select: {
        id: true,
        cityId: true,
      },
    });

    if (!address) {
      throw new BadRequestException(
        'Invalid auto delivery address: must belong to user and be active',
      );
    }

    const provider = await this.prisma.deliveryProvider.findFirst({
      where: { name: 'Tercerizado' },
      select: { id: true },
    });

    if (!provider) {
      throw new BadRequestException(
        'Auto delivery is not available: default provider not found',
      );
    }

    const price = await this.prisma.providerZonePrice.findFirst({
      where: {
        providerId: provider.id,
        cityId: address.cityId,
      },
      select: { id: true },
    });

    if (!price) {
      throw new BadRequestException(
        'Auto delivery is not available for the selected city',
      );
    }
  }

  private async validateAutoDeliveryConfig(
    userId: string,
    config: {
      autoDeliveryEnabled?: boolean;
      autoDeliveryAddressId?: string | null;
      autoDeliveryScheduleStartHour?: number | null;
      autoDeliveryScheduleEndHour?: number | null;
    },
  ) {
    this.validateAutoDeliveryTimeRange(
      config.autoDeliveryScheduleStartHour,
      config.autoDeliveryScheduleEndHour,
    );

    if (config.autoDeliveryAddressId) {
      await this.validateAutoDeliveryAddressOwnership(
        userId,
        config.autoDeliveryAddressId,
      );
    }

    if (!config.autoDeliveryEnabled) return;

    if (
      !config.autoDeliveryAddressId ||
      config.autoDeliveryScheduleStartHour == null ||
      config.autoDeliveryScheduleEndHour == null
    ) {
      throw new BadRequestException(
        'Auto delivery requires address and schedule when enabled',
      );
    }
  }

  async findByUsername(username: string) {
    return this.prisma.user.findUnique({
      where: { username },
      include: {
        referral: true,
        fees: true,
        city: true,
      },
    });
  }

  async findByCode(code: string) {
    // Normalizar: convertir a mayúsculas y trim
    const normalizedCode = code.trim().toUpperCase();

    // Validar formato antes de buscar (opcional, para mejor UX)
    const ubCodePattern = /^UB\d{5}$/;
    if (!ubCodePattern.test(normalizedCode)) {
      return null;
    }

    return this.prisma.user.findUnique({
      where: { code: normalizedCode },
      include: {
        referral: true,
        fees: true,
        city: true,
      },
    });
  }

  async findByDocument(document: string) {
    return this.prisma.user.findFirst({
      where: { document: document.trim() },
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      omit: {
        password: true,
        refreshToken: true,
      },
      include: this.includeFields,
    });
    return user;
  }

  private async generateUbCode() {
    let code: string;

    while (true) {
      const codeNumber = Math.floor(10000 + Math.random() * 90000);
      code = `UB${codeNumber.toString().padStart(5, '0')}`;

      const exists = await this.prisma.user.findUnique({
        where: { code },
      });

      if (!exists) break;
    }

    return code;
  }

  async create(payload: CreateUserDto) {
    // Validar documento único
    const existingByDocument = await this.findByDocument(payload.document);
    if (existingByDocument) {
      throw new ConflictException('Ya existe un usuario con este número de documento');
    }

    const code = await this.generateUbCode();
    const {
      roleId,
      referralId,
      cityId,
      autoDeliveryEnabled,
      autoDeliveryAddressId,
      autoDeliveryScheduleStartHour,
      autoDeliveryScheduleEndHour,
      ...data
    } = payload;

    if (!cityId) throw new BadRequestException('City is required');
    this.validateAutoDeliveryTimeRange(
      autoDeliveryScheduleStartHour,
      autoDeliveryScheduleEndHour,
    );
    if (autoDeliveryEnabled) {
      throw new BadRequestException(
        'Auto delivery cannot be enabled when creating a new user',
      );
    }
    if (autoDeliveryAddressId) {
      throw new BadRequestException(
        'Auto delivery address cannot be set when creating a new user',
      );
    }

    const normalizedFullName = this.normalizeFullName(data.name, data.lastName);

    const userData: Prisma.UserCreateInput = {
      ...data,
      code,
      fullName: normalizedFullName,
      email: data.email.trim().toLowerCase(),
      username: data.email.trim().toLowerCase(),
      password: this.hashService.createHash(data.password),

      role: { connect: { id: roleId } },
      city: { connect: { id: cityId } },
      referral: {},
      autoDeliveryEnabled: autoDeliveryEnabled ?? false,
      autoDeliveryAddress:
        autoDeliveryAddressId != null
          ? { connect: { id: autoDeliveryAddressId } }
          : undefined,
      autoDeliveryScheduleStartHour: autoDeliveryScheduleStartHour ?? null,
      autoDeliveryScheduleEndHour: autoDeliveryScheduleEndHour ?? null,
    };

    if (referralId)
      userData.referral = {
        connect: {
          id: payload.referralId,
        },
      };

    return this.prisma.user.create({
      data: {
        ...userData,
      },
    });
  }

  async update(id: string, payload: UpdateUserDto) {
    const {
      roleId,
      referralId,
      email,
      autoDeliveryEnabled,
      autoDeliveryAddressId,
      autoDeliveryScheduleStartHour,
      autoDeliveryScheduleEndHour,
      ...data
    } = payload;
    const user = await this.findOne(id);
    const normalizedFullName = this.normalizeFullName(
      payload.name || user.name,
      payload.lastName || user.lastName,
    );

    const resolvedAutoDeliveryEnabled =
      autoDeliveryEnabled ?? user.autoDeliveryEnabled;
    const resolvedAutoDeliveryAddressId =
      autoDeliveryAddressId !== undefined
        ? autoDeliveryAddressId
        : user.autoDeliveryAddressId;
    const resolvedAutoDeliveryScheduleStartHour =
      autoDeliveryScheduleStartHour !== undefined
        ? autoDeliveryScheduleStartHour
        : user.autoDeliveryScheduleStartHour;
    const resolvedAutoDeliveryScheduleEndHour =
      autoDeliveryScheduleEndHour !== undefined
        ? autoDeliveryScheduleEndHour
        : user.autoDeliveryScheduleEndHour;

    await this.validateAutoDeliveryConfig(id, {
      autoDeliveryEnabled: resolvedAutoDeliveryEnabled,
      autoDeliveryAddressId: resolvedAutoDeliveryAddressId,
      autoDeliveryScheduleStartHour: resolvedAutoDeliveryScheduleStartHour,
      autoDeliveryScheduleEndHour: resolvedAutoDeliveryScheduleEndHour,
    });

    return this.prisma.user.update({
      where: { id },
      data: {
        ...data,
        ...(email && {
          email: email.trim().toLowerCase(),
          username: email.trim().toLowerCase(),
        }),
        fullName: normalizedFullName,
        password: payload.password
          ? this.hashService.createHash(payload.password)
          : undefined,
        roleId,
        autoDeliveryEnabled,
        autoDeliveryAddressId,
        autoDeliveryScheduleStartHour,
        autoDeliveryScheduleEndHour,
      },
    });
  }

  async updateRefreshToken(id: string, token: string | null) {
    const refreshToken = token ? this.hashService.createHash(token) : null;

    return this.prisma.user.update({
      where: { id },
      data: { refreshToken },
    });
  }

  async remove(id: string) {
    return this.prisma.user.delete({
      where: { id },
    });
  }

  async setActive(id: string, active: boolean) {
    return this.prisma.user.update({
      where: { id },
      data: { active },
      omit: {
        password: true,
        refreshToken: true,
      },
    });
  }
}
