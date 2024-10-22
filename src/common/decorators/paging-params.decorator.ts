import { applyDecorators } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';

export function PagingParams() {
  return applyDecorators(
    ApiQuery({
      name: 'search',
      description: 'Cadena de búsqueda para filtrar',
      required: false,
      type: String,
    }),
    ApiQuery({
      name: 'page',
      description: 'Número de página',
      required: false,
      type: Number,
    }),
    ApiQuery({
      name: 'limit',
      description: 'Límite de registros por página',
      required: false,
      type: Number,
    }),
    ApiQuery({
      name: 'orderBy',
      description: 'Campo para ordenar los registros',
      required: false,
      type: String,
    }),
    ApiQuery({
      name: 'orderDir',
      description: 'Dirección de ordenamiento (ASC o DESC)',
      required: false,
      type: String,
      enum: ['asc', 'desc'],
    }),
  );
}
