import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Group } from '../models/group.model';

export class UserInGroupDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  code: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty()
  email: string;
}

export class GetGroupDto extends OmitType(Group, []) {
  @ApiProperty({
    description: 'List of users in the group',
    type: [UserInGroupDto],
  })
  users: UserInGroupDto[];
}

