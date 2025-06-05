import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma/prisma.service';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { endOfDay, startOfDay } from 'date-fns';

@Injectable()
export class InvoicesRepository {
  constructor(private prisma: PrismaService) {}

  create(data: CreateInvoiceDto) {
    // return this.prisma.invoice.create({
    //   data: {
    //     tipoDocumento: data.tipoDocumento,
    //     establecimiento: data.establecimiento,
    //     punto: data.punto,
    //     numero: data.numero,
    //     descripcion: data.descripcion,
    //     observacion: data.observacion,
    //     fecha: new Date(data.fecha),
    //     tipoEmision: data.tipoEmision,
    //     tipoTransaccion: data.tipoTransaccion,
    //     tipoImpuesto: data.tipoImpuesto,
    //     moneda: data.moneda,
    //     cliente: { ...data.cliente },
    //     usuario: { ...data.usuario },
    //     factura: { ...data.factura },
    //     condicion: {
    //       ...data.condicion,
    //       entregas: data.condicion.entregas.map((entrega) => ({
    //         ...entrega,
    //         infoTarjeta: entrega.infoTarjeta
    //           ? { ...entrega.infoTarjeta }
    //           : undefined,
    //         infoCheque: entrega.infoCheque
    //           ? { ...entrega.infoCheque }
    //           : undefined,
    //       })),
    //       credito: {
    //         ...data.condicion.credito,
    //         infoCuotas: data.condicion.credito.infoCuotas.map((cuota) => ({
    //           ...cuota,
    //         })),
    //       },
    //     },
    //     items: data.items.map((item) => ({ ...item })),
    //     packages: {
    //       connect: data.packageIds.map((id) => ({ id })),
    //     },
    //   },
    // });
  }

  findAll(fechaFrom?: Date, fechaTo?: Date) {
    return this.prisma.invoice.findMany({
      where: {
        fecha: {
          gte: fechaFrom ? startOfDay(fechaFrom) : undefined,
          lte: fechaTo ? endOfDay(fechaTo) : undefined,
        },
      },
      orderBy: {
        fecha: 'desc',
      },
    });
  }

  findOne(id: number) {
    return this.prisma.invoice.findUnique({ where: { id } });
  }
}
