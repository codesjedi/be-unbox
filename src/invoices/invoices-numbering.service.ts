import { Injectable } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';

@Injectable()
export class InvoiceNumberingService {
  constructor(private prisma: PrismaService) {}

  /**
   * Obtiene el siguiente número de factura de forma segura y secuencial
   * para un timbrado y punto de expedición específicos.
   * Utiliza un bloqueo a nivel de base de datos para prevenir race conditions.
   */
  async getNextInvoiceNumber(
    timbrado: string,
    establecimiento: string,
    puntoExpedicion: string,
  ): Promise<number> {
    // La clave del bloqueo debe ser un número único por cada punto de venta.
    // Usamos un hash simple para convertir los strings en un entero para el lock.
    const lockKey = this.createLockKey(
      timbrado,
      establecimiento,
      puntoExpedicion,
    );

    // Ejecutamos toda la lógica dentro de una transacción de Prisma
    return this.prisma.$transaction(async (tx) => {
      // 1. Adquirir el bloqueo. Las peticiones concurrentes para la misma clave esperarán aquí.
      // Este bloqueo se libera automáticamente cuando la transacción termina.
      await tx.$executeRawUnsafe(`SELECT pg_advisory_xact_lock(${lockKey})`);

      // 2. Una vez que tenemos el bloqueo, buscamos el número de factura más alto
      const lastInvoice = await tx.invoice.findFirst({
        where: {
          timbrado,
          establecimiento,
          puntoExpedicion,
        },
        orderBy: {
          number: 'desc',
        },
      });

      // 3. Calculamos el siguiente número
      const lastNumber = lastInvoice?.number || 0;
      const nextNumber = lastNumber + 1;

      // 4. Devolvemos el número. El bloqueo se liberará al salir de la transacción.
      return nextNumber;
    });
  }

  /**
   * Crea una clave numérica única a partir de los datos del punto de venta para usar en el bloqueo.
   */
  private createLockKey(timbrado: string, est: string, pto: string): number {
    const keyString = `${timbrado}-${est}-${pto}`;
    let hash = 0;
    for (let i = 0; i < keyString.length; i++) {
      const char = keyString.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return Math.abs(hash);
  }
}
