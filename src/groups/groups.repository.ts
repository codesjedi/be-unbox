import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { PrismaService } from '@db/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { paginate } from '@common/utils/pagination.util';
import { GroupListDto } from './dto/group-list.dto';

@Injectable()
export class GroupsRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateGroupDto) {
    return this.prisma.group.create({
      data,
    });
  }

  async findAll(params: GroupListDto) {
    const where: Prisma.GroupWhereInput = {};

    if (params.search) {
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { description: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    return paginate({
      model: this.prisma.group,
      where,
      include: {
        _count: {
          select: { users: true },
        },
      },
      orderBy: { name: 'asc' },
      page: params.page,
      limit: params.limit,
    });
  }

  async findOne(id: string) {
    const group = await this.prisma.group.findFirst({
      where: { id },
      include: {
        users: {
          select: {
            id: true,
            code: true,
            name: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    if (!group) throw new NotFoundException(`Group not found`);

    return group;
  }

  async update(id: string, data: UpdateGroupDto) {
    await this.findOne(id);
    return this.prisma.group.update({
      where: { id },
      data,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    
    // Set groupId to null for all users in the group
    await this.prisma.user.updateMany({
      where: { groupId: id },
      data: { groupId: null },
    });

    return this.prisma.group.delete({
      where: { id },
    });
  }
}

