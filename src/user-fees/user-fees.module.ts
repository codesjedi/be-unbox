import { Module } from '@nestjs/common';
import { UserFeesService } from './user-fees.service';
import { UserFeesController } from './user-fees.controller';
import { DatabaseModule } from '@db/database.module';
import { UserFeesRepository } from './user-fees.repository';

@Module({
  imports: [DatabaseModule],
  controllers: [UserFeesController],
  providers: [UserFeesService, UserFeesRepository],
})
export class UserFeesModule {}
