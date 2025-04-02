import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { CommonModule } from '@common/common.module';
import { DatabaseModule } from '@db/database.module';
import { UsersModule } from 'src/users/users.module';
import { AuthService } from './services/auth.service';
import { AuthController } from './controllers/auth.controller';

// Strategies
import { LocalStrategy } from './strategy/local.strategy';
import { JwtStrategy } from './strategy/jwt.strategy';
import { JwtRefreshStrategy } from './strategy/jwt-refresh.strategy';
import { OwnershipGuard } from './guard/owner-access.guard';

@Global()
@Module({
  imports: [
    CommonModule,
    DatabaseModule,
    PassportModule,
    UsersModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: configService.get<string>('JWT_EXPIRES_IN') },
      }),
    }),
  ],
  providers: [
    JwtStrategy,
    LocalStrategy,
    JwtRefreshStrategy,
    OwnershipGuard,
    ConfigService,
    AuthService,
  ],
  exports: [OwnershipGuard],
  controllers: [AuthController],
})
export class AuthModule {}
