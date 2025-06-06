export interface RecibeLoteResponse {
  responseCode: string;
  message: string;
  lote: string;
  success: boolean;
}

export function formatRecibeLote(object: any): RecibeLoteResponse {
  const response = object['ns2:rResEnviLoteDe'];
  const responseCode = response['ns2:dCodRes'];

  return {
    responseCode,
    message: response['ns2:dMsgRes'],
    lote: response['ns2:dProtConsLote'],
    success: responseCode === '0300',
  };
}
