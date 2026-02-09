import {
  Controller,
  Get,
  Post,
  Param,
  Delete,
  UseInterceptors,
  UploadedFile,
  Request,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { PackageImagesService } from './package-images.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags, ApiBody } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { UploadImageDto } from './dto/upload-image.dto';

@Controller('packages/:packageId/images')
@ApiBearerAuth('access-token')
@ApiTags('Package Images')
export class PackageImagesController {
  constructor(private readonly packageImagesService: PackageImagesService) { }

  @Get()
  @RequirePermissions(P.PACKAGE_IMAGE_GET)
  findAll(
    @Param('packageId') packageId: string,
    @Request() req: { user: User },
  ) {
    return this.packageImagesService.findByPackage(packageId, req.user);
  }

  @Post()
  @RequirePermissions(P.PACKAGE_IMAGE_UPLOAD)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    description: 'Image file',
    type: UploadImageDto,
  })
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @Param('packageId') packageId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
          new FileTypeValidator({ fileType: /^image\/(jpeg|png|webp|jpg)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
    @Request() req: { user: User },
  ) {
    return this.packageImagesService.upload(packageId, file, req.user);
  }

  @Delete(':imageId')
  @RequirePermissions(P.PACKAGE_IMAGE_DELETE)
  remove(
    @Param('imageId') imageId: string,
    @Request() req: { user: User },
  ) {
    return this.packageImagesService.delete(imageId, req.user);
  }
}
