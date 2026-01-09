import { InvoiceStates, PrismaClient } from '@prisma/client';
import cron from 'node-cron';
import setApi from 'facturacionelectronicapy-setapi';
import formatInvoiceStatus from './format-invoice-status';

import { join } from 'path';

const certPath = process.env.CERTIFICATE_PATH 
  ? join(process.cwd(), process.env.CERTIFICATE_PATH)
  : join(process.cwd(), 'cert.p12');
const xmlSignPassword = process.env.XML_SIGN_PASSWORD;
const env = process.env.SET_API_ENV as 'test' | 'prod';

const prisma = new PrismaClient();

export function enablePeriodicInvoiceCheck() {
  return cron.schedule('*/10 * * * *', async () => {
    const invoices = await prisma.invoice.findMany({
      where: { status: InvoiceStates.PROCESSING },
      select: { lote: true, id: true },
    });

    try {
      for (const invoice of invoices) {
        const response = await setApi.consultaLote(
          1,
          invoice.lote as any,
          env,
          certPath,
          xmlSignPassword,
        );
        const formatted = formatInvoiceStatus(response);
        if (!formatted.finished) continue;

        // TODO: Handle responses that are still processing
        await prisma.invoice.update({
          where: { lote: invoice.lote },
          data: {
            status: formatted.approved
              ? InvoiceStates.APPROVED
              : InvoiceStates.REJECTED,
            statusCode: formatted.statusCode,
            statusMessage: formatted.statusMessage,
          },
        });
      }
    } catch (error) {
      console.error(error);
    }
  });
}
