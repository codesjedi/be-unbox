import { ApiProperty } from '@nestjs/swagger';
import { GlobalSetting as dbType, Setting } from '@prisma/client';

export class GlobalSetting implements dbType {
  @ApiProperty({
    example: `${Setting.EXCHANGE} | ${Setting.STANDARD_FEE_CARD} | ${Setting.STANDARD_FEE} | ${Setting.DEFAULT_ROLE}`,
  })
  key: Setting;

  @ApiProperty({
    example: '8120',
  })
  value: string;
}
