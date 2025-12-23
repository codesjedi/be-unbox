import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { GroupsService } from './groups.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { Group } from './models/group.model';
import { Permissions } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { GetGroupDto } from './dto/get-group.dto';
import { GroupListDto } from './dto/group-list.dto';
import { PaginatedResponse } from '@common/dtos/paginated.response';

@ApiTags('Groups')
@Controller('groups')
@ApiBearerAuth('access-token')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Post()
  @ApiResponse({ status: 201, type: Group })
  @RequirePermissions(Permissions.GROUP_CREATE)
  create(@Body() createGroupDto: CreateGroupDto) {
    return this.groupsService.create(createGroupDto);
  }

  @Get()
  @ApiOkResponse({ type: PaginatedResponse<Group> })
  @RequirePermissions(Permissions.GROUP_GET)
  findAll(@Query() params: GroupListDto) {
    return this.groupsService.findAll(params);
  }

  @Get(':id')
  @ApiOkResponse({ type: GetGroupDto })
  @RequirePermissions(Permissions.GROUP_GET)
  findOne(@Param('id') id: string) {
    return this.groupsService.findOne(id);
  }

  @Put(':id')
  @ApiOkResponse({ type: Group })
  @RequirePermissions(Permissions.GROUP_UPDATE)
  update(@Param('id') id: string, @Body() updateGroupDto: UpdateGroupDto) {
    return this.groupsService.update(id, updateGroupDto);
  }

  @Delete(':id')
  @RequirePermissions(Permissions.GROUP_DELETE)
  remove(@Param('id') id: string) {
    return this.groupsService.remove(id);
  }
}

