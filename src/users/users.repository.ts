import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '@db/prisma/prisma.service';
import { HashService } from 'src/common/services/hash.service';
import { paginate } from '@common/utils/pagination.util';
import { UserListDto } from './dto/user-list.dto';
import { Prisma } from '@prisma/client';
import { endOfDay, startOfDay } from 'date-fns';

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
    const { roleId, referralId, cityId, ...data } = payload;

    if (!cityId) throw new BadRequestException('City is required');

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
    const { roleId, referralId, email, ...data } = payload;
    const user = await this.findOne(id);
    const normalizedFullName = this.normalizeFullName(
      payload.name || user.name,
      payload.lastName || user.lastName,
    );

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
