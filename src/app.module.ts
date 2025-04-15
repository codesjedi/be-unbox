import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import { config } from './config';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { APP_GUARD } from '@nestjs/core';
import { PermissionsGuard } from './auth/guard/permissions.guard';
import { JwtGuard } from './auth/guard/jwt-auth.guard';
import { UserBillingModule } from './user-billing/user-billing.module';
import { UserAddressModule } from './user-address/user-address.module';
import { ProfileModule } from './profile/profile.module';
import { ZonesModule } from './zones/zones.module';
import { ReferralsModule } from './referrals/referrals.module';
import { StoresModule } from './stores/stores.module';
import { PackagesModule } from './packages/packages.module';
import { UserFeesModule } from './user-fees/user-fees.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '.env',
      isGlobal: true,
      load: [config],
      validationSchema: Joi.object({
        HTTP_PORT: Joi.number().default(2001),
        DATABASE_URL: Joi.string().required(),
        JWT_SECRET: Joi.string().required(),
        JWT_EXPIRES_IN: Joi.string().required(),
        JWT_EXPIRES_IN_REFRESH: Joi.string().required(),
        DEFAULT_ROLE: Joi.string().uuid().required(),
      }),
    }),
    DatabaseModule,
    AuthModule,
    CommonModule,
    UsersModule,
    UserAddressModule,
    UserBillingModule,
    UserFeesModule,

    PackagesModule,
    PermissionsModule,
    ProfileModule,
    ReferralsModule,
    RolesModule,
    StoresModule,
    ZonesModule,
  ],
  controllers: [],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
  ],
})
export class AppModule {}
