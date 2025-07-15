import { SaleDelivery, SaleExtraItem, SalePackage } from '@prisma/client';
import { Sale } from '../model/sale.model';

export class DetailedSale extends Sale {
  deliveries: SaleDelivery[];
  packages: SalePackage[];
  extraItems: SaleExtraItem[];
}
