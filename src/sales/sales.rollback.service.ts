import { Injectable } from '@nestjs/common';
import { SalesRollbackRepository } from './sales.rollback.repository';
import { User } from '@prisma/client';

@Injectable()
export class SalesRollbackService {
  constructor(
    private salesRollbackRepository: SalesRollbackRepository,
  ) { }

  /**
   * Quita un paquete específico de una venta.
   * - Valida que el paquete pertenezca a la venta
   * - Verifica que el paquete no esté en estado DELIVERED
   * - Verifica que la venta no esté pagada
   * - Desvincula el paquete del delivery si existe
   * - Elimina la venta si queda vacía
   * - Retorna el paquete a estado IN_DEPOSIT
   */
  revertPackageFromSale(packageId: string, saleId: string, user: User) {
    return this.salesRollbackRepository.revertPackageFromSale(packageId, saleId, user);
  }

  /**
   * Quita un delivery completo de una venta
   */
  revertDeliveryFromSale(deliveryId: string, saleId: string, user: User) {
    return this.salesRollbackRepository.revertDeliveryFromSale(deliveryId, saleId, user);
  }

  /**
   * Quita un extra item de una venta
   */
  revertExtraItemFromSale(extraItemId: string, saleId: string, user: User) {
    return this.salesRollbackRepository.revertExtraItemFromSale(extraItemId, saleId, user);
  }
}
