import { Injectable } from '@nestjs/common';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { GroupsRepository } from './groups.repository';
import { GroupListDto } from './dto/group-list.dto';
import { PaginatedResponse } from '@common/dtos/paginated.response';
import { Group } from './models/group.model';

@Injectable()
export class GroupsService {
  constructor(private groupsRepository: GroupsRepository) {}

  create(createGroupDto: CreateGroupDto) {
    return this.groupsRepository.create(createGroupDto);
  }

  async findAll(
    params: GroupListDto,
  ): Promise<PaginatedResponse<Group>> {
    return this.groupsRepository.findAll(params);
  }

  findOne(id: string) {
    return this.groupsRepository.findOne(id);
  }

  update(id: string, updateGroupDto: UpdateGroupDto) {
    return this.groupsRepository.update(id, updateGroupDto);
  }

  remove(id: string) {
    return this.groupsRepository.remove(id);
  }
}

