import { InvoiceStates, PrismaClient } from '@prisma/client';
import cron from 'node-cron';
import setApi from 'facturacionelectronicapy-setapi';
import formatInvoiceStatus from './format-invoice-status';

const certPath = './cert.p12';
const xmlSignPassword = process.env.XML_SIGN_PASSWORD;
const env = process.env.SET_API_ENV as 'test' | 'prod';

const prisma = new PrismaClient();

export function enablePeriodicInvoiceCheck() {
  return cron.schedule('*/10 * * * *', async () => {
    console.time('time');

    const invoices = await prisma.invoice.findMany({
      where: { status: InvoiceStates.PROCESSING },
      select: { lote: true, id: true },
    });

    try {
      for (let invoice of invoices) {
        const response = await setApi.consultaLote(
          1,
          Number(invoice.lote),
          env,
          certPath,
          xmlSignPassword,
        );
        const formatted = formatInvoiceStatus(response);
        if (!formatted.finished) continue;

        // !Handle responses that are still processing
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
    console.log('Invoices updated');
  });
}
