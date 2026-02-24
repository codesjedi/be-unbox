import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import cron from 'node-cron';
import { MailService } from '../mail.service';
import {
  INACTIVE_CUSTOMER_CAMPAIGN_KEY,
  INACTIVE_CUSTOMER_CRON_EXPRESSION,
} from '../constants';

@Injectable()
export class InactiveCustomerReactivationCronService implements OnModuleInit {
  private scheduled = false;

  constructor(private readonly mailService: MailService) {}

  onModuleInit() {
    if (this.scheduled) {
      return;
    }

    this.scheduled = true;
    Logger.log(
      `[${INACTIVE_CUSTOMER_CAMPAIGN_KEY}] Scheduling cron "${INACTIVE_CUSTOMER_CRON_EXPRESSION}".`,
      'MailCron',
    );

    cron.schedule(INACTIVE_CUSTOMER_CRON_EXPRESSION, async () => {
      Logger.log(
        `[${INACTIVE_CUSTOMER_CAMPAIGN_KEY}] Running scheduled campaign.`,
        'MailCron',
      );

      try {
        const result =
          await this.mailService.sendInactiveCustomerReactivationCampaign();
        Logger.log(
          `[${INACTIVE_CUSTOMER_CAMPAIGN_KEY}] Finished: queued=${result.queued}, sent=${result.sent}, failed=${result.failed}, skipped=${result.skipped}.`,
          'MailCron',
        );
      } catch (error) {
        Logger.error(
          `[${INACTIVE_CUSTOMER_CAMPAIGN_KEY}] Cron execution failed: ${error.message}`,
          'MailCron',
        );
      }
    });
  }
}
