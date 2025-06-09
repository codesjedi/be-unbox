export default function formatInvoiceStatus(data: any) {
  // console.log(data);

  const response = data['ns2:rResEnviConsLoteDe'];
  const statusData = response['ns2:gResProcLote'];

  const status = statusData?.['ns2:dEstRes'];

  const processing = response['ns2:dCodResLot'] === '0361';

  if (!statusData) console.log('\n\n', data);

  return {
    status,
    finished: !!status || processing,
    approved: status === 'Aprobado',
    statusCode: statusData?.['ns2:gResProc']?.['ns2:dCodRes'],
    statusMessage: statusData?.['ns2:gResProc']?.['ns2:dMsgRes'],
  };
}
