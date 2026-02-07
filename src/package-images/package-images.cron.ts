import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '@db/prisma/prisma.service';
import { R2Service } from 'src/r2/r2.service';

@Injectable()
export class PackageImagesCronService {
  private readonly logger = new Logger(PackageImagesCronService.name);

  constructor(
    private prisma: PrismaService,
    private r2Service: R2Service,
  ) { }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleCleanup() {
    this.logger.log('Starting expired package images cleanup...');

    const now = new Date();

    // Find expired active images
    const expiredImages = await this.prisma.packageImage.findMany({
      where: {
        expiresAt: {
          lt: now,
        },
        deleted: false,
      },
      take: 100, // Process in batches to avoid overwhelming
    });

    if (expiredImages.length === 0) {
      this.logger.log('No expired images found.');
      return;
    }

    this.logger.log(`Found ${expiredImages.length} expired images to cleanup.`);

    let successCount = 0;
    let errorCount = 0;

    for (const image of expiredImages) {
      try {
        // Delete from R2
        await this.r2Service.deleteFile(image.s3Key);

        // Mark as deleted in DB
        await this.prisma.packageImage.update({
          where: { id: image.id },
          data: {
            deleted: true,
            deletedAt: new Date(),
          },
        });

        successCount++;
      } catch (error) {
        this.logger.error(
          `Failed to cleanup image ${image.id} (${image.s3Key}): ${error.message}`,
        );
        errorCount++;
      }
    }

    this.logger.log(
      `Cleanup finished. Success: ${successCount}, Errors: ${errorCount}`,
    );
  }
}
