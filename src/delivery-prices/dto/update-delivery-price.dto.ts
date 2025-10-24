import { PartialType } from '@nestjs/swagger';
import { CreateDeliveryPriceDto } from './create-delivery-price.dto';

export class UpdateDeliveryPriceDto extends PartialType(CreateDeliveryPriceDto) {}
