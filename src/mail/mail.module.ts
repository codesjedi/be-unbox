import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { join } from 'path';
import { MailerModule } from '@nestjs-modules/mailer';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';

import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { DatabaseModule } from '@db/database.module';
import { ContextResolverService } from './context-resolver.service';

import { AwsWebhooksService } from './webhooks/aws-webhooks.service';
import { AwsWebhooksController } from './webhooks/aws-webhooks.controller';
import { HttpModule } from '@nestjs/axios';
import { MailRepository } from './mail.repository';
import { InactiveCustomerReactivationCronService } from './utils/inactive-customer-reactivation.cron';

@Global()
@Module({
  imports: [
    HttpModule,
    ConfigModule,
    DatabaseModule,
    MailerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (config: ConfigService) => ({
        transport: {
          host: config.get<string>('MAIL_HOST'),
          port: config.get<number>('MAIL_PORT'),
          auth: {
            user: config.get<string>('MAIL_USER'),
            pass: config.get<string>('MAIL_PASS'),
          },
        },
        defaults: {
          from: `"${config.get('MAIL_FROM_NAME')}" <${config.get('MAIL_FROM_EMAIL')}>`,
        },
        template: {
          dir: join(__dirname, '../../assets/templates/mail'),
          adapter: new HandlebarsAdapter(),
          options: {
            strict: true,
          },
        },
      }),
    }),
  ],
  providers: [
    MailService,
    AwsWebhooksService,
    MailRepository,
    ContextResolverService,
    InactiveCustomerReactivationCronService,
  ],
  exports: [MailService],
  controllers: [MailController, AwsWebhooksController],
})
export class MailModule {}
