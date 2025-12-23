import { OmitType } from '@nestjs/swagger';
import { Group } from '../models/group.model';

export class CreateGroupDto extends OmitType(Group, [
  'id',
  'createdAt',
  'updatedAt',
]) {}

