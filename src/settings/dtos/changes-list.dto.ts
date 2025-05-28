import { ApiProperty } from '@nestjs/swagger';

export class User {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty()
  code: string;
}

export class ChangeListDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  key: string;

  @ApiProperty()
  oldValue: string;

  @ApiProperty()
  newValue: string;

  @ApiProperty()
  changedBy: string;

  @ApiProperty()
  changedAt: Date;

  @ApiProperty({ type: User })
  user: User;
}
