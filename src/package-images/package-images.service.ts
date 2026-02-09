import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { R2Service } from 'src/r2/r2.service';
import { User } from '@prisma/client';
import { Setting } from '@prisma/client';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PackageImagesService {
  private readonly logger = new Logger(PackageImagesService.name);

  constructor(
    private prisma: PrismaService,
    private r2Service: R2Service,
    private configService: ConfigService,
  ) { }

  async upload(packageId: string, file: Express.Multer.File, user: User) {
    const pkg = await this.prisma.package.findUnique({
      where: { id: packageId },
    });

    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    // Generate a unique key for the file
    // Format: packages/{packageId}/{timestamp}-{filename}
    const timestamp = Date.now();
    const cleanFileName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const key = `packages/${packageId}/${timestamp}-${cleanFileName}`;

    // Upload to R2
    await this.r2Service.uploadFile(file, key);

    // Calculate expiration date
    const expirationSetting = await this.prisma.globalSetting.findUnique({
      where: { key: Setting.PACKAGE_IMAGE_EXPIRATION_DAYS },
    });

    const expirationDays = expirationSetting
      ? parseInt(expirationSetting.value, 10)
      : 90;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expirationDays);

    // Create DB record
    const newImage = await this.prisma.packageImage.create({
      data: {
        packageId,
        s3Key: key,
        fileName: file.originalname,
        contentType: file.mimetype,
        size: file.size,
        uploadedBy: user.id,
        expiresAt,
      },
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    const url = await this.r2Service.getSignedUrl(newImage.s3Key);

    return {
      ...newImage,
      url,
    };
  }

  async findByPackage(packageId: string, user: User) {
    const pkg = await this.prisma.package.findUnique({
      where: { id: packageId },
      include: { user: true },
    });

    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    const canReadPackages = await this.prisma.rolePermission.findFirst({
      where: {
        roleId: user.roleId,
        permission: { name: 'PACKAGE_GET' },
      },
    });

    // If user cannot read all packages, enforce ownership
    if (!canReadPackages && pkg.userId !== user.id) {
      throw new ForbiddenException(
        'No tiene permisos para ver las imágenes de este paquete',
      );
    }

    const images = await this.prisma.packageImage.findMany({
      where: {
        packageId,
        deleted: false,
      },
      include: {
        uploader: {
          select: {
            id: true,
            name: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Generate signed URLs for each image
    return Promise.all(
      images.map(async (image) => {
        const url = await this.r2Service.getSignedUrl(image.s3Key);
        return {
          ...image,
          url,
        };
      }),
    );
  }

  async delete(imageId: string, user: User) {
    const image = await this.prisma.packageImage.findUnique({
      where: { id: imageId },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    if (image.deleted) {
      throw new NotFoundException('Image already deleted');
    }

    // Soft delete
    await this.prisma.packageImage.update({
      where: { id: imageId },
      data: {
        deleted: true,
        deletedAt: new Date(),
        deletedBy: user.id,
      },
    });

    // We keep the file in R2 until the cron job cleans it up or we can delete it immediately if we prefer.
    // However, the requirement says "expiresAt", implying automatic cleanup.
    // But for manual delete, we might want to remove it from R2 or just mark it as deleted.
    // The plan says "Soft delete", so we just mark it in DB.
    // The cron job will clean up EXPIRED images.
    // But what about DELETED images? 
    // Usually soft delete means we keep it. But in this case, if the user wants to delete it, maybe we should delete from R2 too?
    // Let's stick to soft delete in DB for audit, but maybe invalidating the URL is enough.
    // Access to the file via R2 is only possible via Signed URL, so if we don't generate it anymore, it's effectively deleted for the user.
    // But to save space, we should probably delete from R2 eventually.
    // For now, soft delete in DB is what was agreed.
  }
}
