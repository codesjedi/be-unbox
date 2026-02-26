import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { PrismaService } from '@db/prisma/prisma.service';
import { R2Service } from 'src/r2/r2.service';
import { Setting, User } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { lastValueFrom } from 'rxjs';

export type PackageImageSourceInput = 'MANUAL' | 'HELGA';

export type PackageImageSourceMeta = {
  source: PackageImageSourceInput;
  sourceRef?: string | null;
};

type UploadFromBufferResult = {
  created: boolean;
  deduplicated: boolean;
  image: any;
};

@Injectable()
export class PackageImagesService {
  private readonly logger = new Logger(PackageImagesService.name);
  private readonly allowedImageTypes = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
  ]);

  constructor(
    private prisma: PrismaService,
    private r2Service: R2Service,
    private configService: ConfigService,
    private httpService: HttpService,
  ) {}

  async upload(packageId: string, file: Express.Multer.File, user: User) {
    const result = await this.uploadFromBuffer(
      packageId,
      file.buffer,
      file.mimetype,
      file.originalname,
      user.id,
      {
        source: 'MANUAL',
      },
    );

    return result.image;
  }

  async uploadFromRemoteUrl(
    packageId: string,
    url: string,
    actorUserId: string,
    sourceMeta: PackageImageSourceMeta,
  ) {
    const response = await lastValueFrom(
      this.httpService.get<ArrayBuffer>(url, {
        responseType: 'arraybuffer',
        timeout: Number(this.configService.get('HELGA_IMAGE_SYNC_TIMEOUT_MS') || 10000),
      }),
    );

    const mimeType = String(response.headers['content-type'] || '').split(';')[0].trim();
    const cleanUrl = url.split('?')[0];
    const fileNameFromUrl = cleanUrl.substring(cleanUrl.lastIndexOf('/') + 1) || `image-${Date.now()}`;

    return this.uploadFromBuffer(
      packageId,
      Buffer.from(response.data),
      mimeType || 'application/octet-stream',
      fileNameFromUrl,
      actorUserId,
      sourceMeta,
    );
  }

  async uploadFromBuffer(
    packageId: string,
    buffer: Buffer,
    mimeType: string,
    originalName: string,
    actorUserId: string,
    sourceMeta: PackageImageSourceMeta,
  ): Promise<UploadFromBufferResult> {
    await this.validatePackageAndActor(packageId, actorUserId);

    const resolvedMimeType = this.resolveAcceptedMimeType(
      mimeType,
      originalName,
      buffer,
    );

    if (!resolvedMimeType) {
      throw new Error(`Unsupported image type: ${mimeType}`);
    }

    const checksum = this.calculateChecksum(buffer);

    const duplicated = await this.prisma.packageImage.findFirst({
      where: {
        packageId,
        checksum,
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
    });

    if (duplicated) {
      return {
        created: false,
        deduplicated: true,
        image: {
          ...duplicated,
          url: await this.r2Service.getSignedUrl(duplicated.s3Key),
        },
      };
    }

    const timestamp = Date.now();
    const cleanFileName = this.cleanFileName(originalName);
    const key = `packages/${packageId}/${timestamp}-${cleanFileName}`;

    await this.r2Service.uploadFile(
      {
        buffer,
        mimetype: resolvedMimeType,
        originalname: cleanFileName,
      } as Express.Multer.File,
      key,
    );

    const expirationSetting = await this.prisma.globalSetting.findUnique({
      where: { key: Setting.PACKAGE_IMAGE_EXPIRATION_DAYS },
    });

    const expirationDays = expirationSetting ? parseInt(expirationSetting.value, 10) : 90;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expirationDays);

    const newImage = await this.prisma.packageImage.create({
      data: {
        packageId,
        s3Key: key,
        fileName: cleanFileName,
        contentType: resolvedMimeType,
        size: buffer.byteLength,
        uploadedBy: actorUserId,
        expiresAt,
        source: sourceMeta.source,
        sourceRef: sourceMeta.sourceRef || null,
        checksum,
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
      created: true,
      deduplicated: false,
      image: {
        ...newImage,
        url,
      },
    };
  }

  async hasImageBySourceRef(packageId: string, sourceRef: string) {
    const image = await this.prisma.packageImage.findFirst({
      where: {
        packageId,
        sourceRef,
        deleted: false,
      },
      select: {
        id: true,
      },
    });

    return Boolean(image);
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

    await this.prisma.packageImage.update({
      where: { id: imageId },
      data: {
        deleted: true,
        deletedAt: new Date(),
        deletedBy: user.id,
      },
    });

    return { success: true };
  }

  private calculateChecksum(buffer: Buffer): string {
    return createHash('sha256').update(buffer).digest('hex');
  }

  private cleanFileName(name: string): string {
    return (name || 'image').replace(/[^a-zA-Z0-9.-]/g, '_');
  }

  private resolveAcceptedMimeType(
    mimeType: string,
    originalName: string,
    buffer: Buffer,
  ): string | null {
    const normalizedMime = String(mimeType || '').toLowerCase().trim();

    if (this.allowedImageTypes.has(normalizedMime)) {
      return normalizedMime;
    }

    const bySignature = this.detectMimeTypeFromSignature(buffer);
    if (bySignature && this.allowedImageTypes.has(bySignature)) {
      return bySignature;
    }

    const byExtension = this.detectMimeTypeFromExtension(originalName);
    if (byExtension && this.allowedImageTypes.has(byExtension)) {
      return byExtension;
    }

    return null;
  }

  private detectMimeTypeFromExtension(name: string): string | null {
    const lower = (name || '').toLowerCase();
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.webp')) return 'image/webp';
    return null;
  }

  private detectMimeTypeFromSignature(buffer: Buffer): string | null {
    if (!buffer || buffer.length < 12) return null;

    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg';
    }

    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return 'image/png';
    }

    if (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    ) {
      return 'image/webp';
    }

    return null;
  }

  private async validatePackageAndActor(packageId: string, actorUserId: string) {
    const [pkg, actor] = await Promise.all([
      this.prisma.package.findUnique({
        where: { id: packageId },
        select: { id: true },
      }),
      this.prisma.user.findUnique({
        where: { id: actorUserId },
        select: { id: true, active: true },
      }),
    ]);

    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    if (!actor || !actor.active) {
      this.logger.warn(`Actor ${actorUserId} is missing or inactive. Image upload skipped.`);
      throw new NotFoundException('Uploader user not found or inactive');
    }
  }
}
