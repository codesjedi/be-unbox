import { Delivery } from '../models/delivery.model';
import { ApiProperty, OmitType } from '@nestjs/swagger';

export class CreateDeliveryDto extends OmitType(Delivery, [
  'id',
  'provider',
  'userAddress',
  'status',
  'exchange',
  'invoiceId',
  'scheduleStartTime',
  'scheduleEndTime',
  'createdAt',
]) {
  @ApiProperty({
    description: 'Packages ids',
    example: ['123e4567-e89b-12d3-a456-426614174000'],
  })
  packages: string[];

  @ApiProperty({
    description:
      'Fecha programada para el delivery. Cuando es autogestión (requestedByCustomer=true), debe ser un día hábil (lunes-sábado, excluyendo días festivos). Si la fecha no es día hábil, se ajustará automáticamente al siguiente día hábil. Formato: ISO 8601 con timezone (America/Asuncion).',
    example: '2024-03-15T00:00:00.000Z',
  })
  scheduleDate: Date;

  @ApiProperty({
    description:
      'Hora de inicio del rango de entrega. Requerido para autogestión. Rangos permitidos: Lunes-Viernes: 9:00 AM - 6:00 PM (18:00), Sábados: 9:00 AM - 12:00 PM (12:00). Formato: ISO 8601 con timezone (America/Asuncion).',
    example: '2024-03-15T09:00:00.000Z',
    required: false,
  })
  scheduleStartTime?: Date;

  @ApiProperty({
    description:
      'Hora de fin del rango de entrega. Requerido para autogestión. Rangos permitidos: Lunes-Viernes: 9:00 AM - 6:00 PM (18:00), Sábados: 9:00 AM - 12:00 PM (12:00). Formato: ISO 8601 con timezone (America/Asuncion).',
    example: '2024-03-15T18:00:00.000Z',
    required: false,
  })
  scheduleEndTime?: Date;
}
