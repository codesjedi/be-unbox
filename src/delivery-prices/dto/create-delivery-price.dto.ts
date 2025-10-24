import { DeliveryPrice } from "../model/delivery-price.model";
import { OmitType } from "@nestjs/swagger";

export class CreateDeliveryPriceDto extends OmitType(DeliveryPrice, ['id']) {}
