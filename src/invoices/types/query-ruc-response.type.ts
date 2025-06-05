export enum ResponseCode {
  RUC_NOT_FOUND = '0500',
  FORBIDDEN = '0501',
  SUCCESS = '0502',
}

export enum StatusCode {
  ACTIVO = 'ACT',
  SUSPENSION_TEMPORAL = 'SUS',
  SUSPENCION_ADMINISTRATIVA = 'SAD',
  BLOQUEADO = 'BLQ',
  CANCELADO = 'CAN',
  CANCELADO_DEFINITIVO = 'CDE',
}

export interface QueryRucResponse {
  code: ResponseCode;
  message: string;
  data?: {
    ruc: string;
    companyName: string;
    statusCode: StatusCode;
    status: string;
    isFacturadorElectronico: boolean;
  };
}
