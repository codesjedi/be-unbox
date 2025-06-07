export default function formatInvoiceStatus(data: any) {
  console.log(data);

  const response = data['ns2:rResEnviConsLoteDe'];
  const statusData = response['ns2:gResProcLote'];

  const status = statusData['ns2:dEstRes'];

  return {
    status,
    approved: status === 'Aprobado',
    statusCode: statusData['ns2:gResProc']['ns2:dCodRes'],
    statusMessage: statusData['ns2:gResProc']['ns2:dMsgRes'],
  };
}
