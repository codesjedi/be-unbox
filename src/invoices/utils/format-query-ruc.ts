import { NotFoundException } from '@nestjs/common';
import { QueryRucResponse } from '../types/query-ruc-response.type';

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

export function formatQueryRuc(object: any): QueryRucResponse {
  const response = object['ns2:rResEnviConsRUC'];

  if (!response) throw new NotFoundException('RUC not found');

  const rucData = response['ns2:xContRUC'];

  return {
    code: response['ns2:dCodRes'],
    message: response['ns2:dMsgRes'],
    data: {
      ruc: rucData?.['ns2:dRUCCons'],
      companyName: rucData?.['ns2:dRazCons'],
      statusCode: rucData?.['ns2:dCodEstCons'],
      status: rucData?.['ns2:dDesEstCons'],
      isFacturadorElectronico: rucData?.['ns2:dRUCFactElec'] !== 'N',
    },
  };
}
