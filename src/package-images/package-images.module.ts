import { Module } from '@nestjs/common';
import { PackageImagesService } from './package-images.service';
import { PackageImagesController } from './package-images.controller';
import { R2Module } from 'src/r2/r2.module';
import { DatabaseModule } from '@db/database.module';
import { PackageImagesCronService } from './package-images.cron';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [R2Module, DatabaseModule, HttpModule],
  controllers: [PackageImagesController],
  providers: [PackageImagesService, PackageImagesCronService],
  exports: [PackageImagesService],
})
export class PackageImagesModule { }
