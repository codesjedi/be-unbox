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
import { HelgaModule } from './helga/helga.module';
import { SettingsModule } from './settings/settings.module';
import { SalesModule } from './sales/sales.module';
import { FacturaModule } from './invoices/invoices.module';
import { DeliveriesModule } from './deliveries/deliveries.module';
import { SaleExtraItemsModule } from './sale-extra-items/sale-extra-items.module';
import { ReportsModule } from './reports/reports.module';
import { WhatsappModule } from './whatsapp/whatsapp.module';
import { MailModule } from './mail/mail.module';
import { BackofficeNotificationsModule } from './backoffice-notifications/backoffice-notifications.module';
import { EmailTemplatesModule } from './email-templates/email-templates.module';
import { PackageAdditionalCostsModule } from './package-additional-costs/package-additional-costs.module';
import { ProvidersModule } from './providers/providers.module';
import { DeliveryPricesModule } from './delivery-prices/delivery-prices.module';
import { GroupsModule } from './groups/groups.module';
import { SentryModule } from "@sentry/nestjs/setup";
import { R2Module } from './r2/r2.module';
import { PackageImagesModule } from './package-images/package-images.module';
import { CommissionsModule } from './commissions/commissions.module';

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
        HELGA_APP_ID: Joi.string().required(),
        HELGA_SECRET: Joi.string().required(),
        HELGA_USERNAME: Joi.string().required(),
        HELGA_CLIENT_ID: Joi.number().required(),
        HELGA_PASSWORD: Joi.string().required(),
        HELGA_HOST: Joi.string().required(),
        HELGA_ORIGIN: Joi.string().default('https://www.example.com'),
        HELGA_SCRAPER_USERNAME: Joi.string().optional(),
        HELGA_SCRAPER_PASSWORD: Joi.string().optional(),
        HELGA_IMAGE_SYNC_ENABLED: Joi.boolean().default(true),
        HELGA_IMAGE_SYNC_TIMEOUT_MS: Joi.number().default(10000),
        HELGA_IMAGE_BACKFILL_BATCH: Joi.number().default(100),
        HELGA_WEBHOOK_AUDIT_RETENTION_DAYS: Joi.number().default(90),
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
    HelgaModule,
    SettingsModule,
    SalesModule,
    FacturaModule,
    DeliveriesModule,
    SaleExtraItemsModule,
    ReportsModule,
    WhatsappModule,
    MailModule,
    BackofficeNotificationsModule,
    EmailTemplatesModule,
    PackageAdditionalCostsModule,
    ProvidersModule,
    DeliveryPricesModule,
    GroupsModule,
    CommissionsModule,
    R2Module,
    PackageImagesModule,
    SentryModule.forRoot()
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
export class AppModule { }
