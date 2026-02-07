import { Module, Global } from '@nestjs/common';
import { R2Service } from './r2.service';
import { ConfigModule } from '@nestjs/config';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [R2Service],
  exports: [R2Service],
})
export class R2Module { }
