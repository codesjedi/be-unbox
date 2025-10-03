import { Global, Module } from '@nestjs/common';
import { HashService } from './services/hash.service';
import { EventsGateway } from './events.gateway';

@Global()
@Module({
  providers: [HashService, EventsGateway],
  exports: [HashService, EventsGateway],
})
export class CommonModule {}
