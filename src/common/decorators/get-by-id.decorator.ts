import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';

export function GetById(itemSchema: any) {
  return applyDecorators(
    ApiOperation({ summary: 'Obtener por id' }),
    ApiResponse({
      status: 200,
      description: 'Ok',
      schema: itemSchema,
    }),
    ApiResponse({ status: 500, description: 'Error en el servidor' }),
  );
}
