import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { PagingParams } from 'src/common/decorators/paging-params.decorator';

export function GetPaginate(itemSchema: any) {
  return applyDecorators(
    ApiOperation({ summary: 'Obtener lista paginado' }),
    ApiResponse({
      status: 200,
      description: 'Ok',
      schema: {
        type: 'object',
        properties: {
          data: {
            type: 'array',
            items: itemSchema,
          },
          total: {
            type: 'number',
            description: 'Número total de elementos',
          },
          page: {
            type: 'number',
            description: 'Número de página actual',
          },
          limit: {
            type: 'number',
            description: 'Número de elementos por página',
          },
          totalPages: {
            type: 'number',
            description: 'Número total de páginas',
          },
        },
      },
    }),
    ApiResponse({ status: 500, description: 'Error en el servidor' }),
    PagingParams(),
  );
}
