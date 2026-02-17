import {
  Controller,
  Post,
  Body,
  Req,
  Get,
  Param,
  Put,
  Delete,
  Query,
} from '@nestjs/common';
import { SalesService } from './sales.service';
import { SalesRollbackService } from './sales.rollback.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalePayment, User } from '@prisma/client';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiParam,
} from '@nestjs/swagger';
import { SalesListDto } from './dto/sales-list.dto';

import { Permissions as P } from 'src/auth/types/permissions.enum';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';

@Controller('sales')
@ApiBearerAuth('access-token')
@ApiTags('Sales')
export class SalesController {
  constructor(
    private readonly salesService: SalesService,
    private readonly salesRollbackService: SalesRollbackService,
  ) { }

  @Post()
  @ApiOperation({
    summary: 'Crear una nueva venta',
    description: `Crea una nueva venta con paquetes y opcionalmente un delivery.
    
**Autogestión (requestedByCustomer = true):**
Cuando el flag \`requestedByCustomer\` es \`true\`, se activa el modo autogestión que aplica validaciones especiales:

- **Días hábiles**: La fecha de entrega (\`delivery.scheduleDate\`) debe ser un día hábil (lunes-sábado, excluyendo días festivos). Si la fecha no es día hábil, se ajustará automáticamente al siguiente día hábil.

- **Rangos horarios permitidos**:
  - **Lunes-Viernes**: 9:00 AM - 6:00 PM (18:00)
  - **Sábados**: 9:00 AM - 12:00 PM (12:00)
  - **Domingos**: No permitidos

- **Campos requeridos para autogestión**: \`scheduleStartTime\` y \`scheduleEndTime\` son obligatorios cuando \`requestedByCustomer = true\`.

- **Timezone**: Todas las fechas deben estar en formato ISO 8601 con timezone America/Asuncion.

**Ejemplo de request para autogestión:**
\`\`\`json
{
  "requestedByCustomer": true,
  "delivery": {
    "scheduleDate": "2024-03-15T00:00:00.000Z",
    "scheduleStartTime": "2024-03-15T09:00:00.000Z",
    "scheduleEndTime": "2024-03-15T18:00:00.000Z",
    ...
  },
  ...
}
\`\`\`

**Nota**: Si la fecha seleccionada no es día hábil, el sistema la ajustará automáticamente al siguiente día hábil disponible.`,
  })
  @ApiResponse({
    status: 201,
    description: 'Venta creada exitosamente',
  })
  @ApiResponse({
    status: 400,
    description:
      'Error de validación. Posibles causas: fecha no hábil, horario inválido, campos requeridos faltantes, o monto de pagos insuficiente.',
  })
  @ApiResponse({
    status: 403,
    description: 'No tiene permisos suficientes para crear la venta',
  })
  create(
    @Body() createSaleDto: CreateSaleDto,
    @Req() req: Request & { user: User },
  ) {
    const user: User = req.user;
    return this.salesService.create(createSaleDto, user);
  }

  @Put('payment/verify/:saleId')
  @RequirePermissions(P.SALE_VERIFY_PAYMENT)
  verifyPayment(@Param('saleId') saleId: string) {
    return this.salesService.verifyPayment(saleId);
  }

  @Put('payment/:saleId')
  @RequirePermissions(P.SALE_UPDATE_PAYMENTS)
  updatePayments(
    @Param('saleId') saleId: string,
    @Body() payload: SalePayment[],
  ) {
    return this.salesService.updatePayments(saleId, payload);
  }

  @Put('revert/:packageId')
  @RequirePermissions(P.PACKAGE_UPDATE)
  @ApiOperation({
    summary: 'LEGACY - Pasar paquete a depósito por packageId',
    description:
      'Endpoint legacy. Preferir DELETE /sales/:saleId/packages/:packageId para flujos nuevos.',
  })
  revertPackageToDeposit(
    @Param('packageId') packageId: string,
    @Req() req: Request & { user: User },
  ) {
    return this.salesService.revertPackageToDeposit(packageId, req.user);
  }

  @Delete(':saleId/packages/:packageId')
  @RequirePermissions(P.PACKAGE_UPDATE)
  @ApiOperation({
    summary: 'Quitar un paquete de una venta',
    description: `Remueve un paquete específico de una venta existente.

**Comportamiento:**
- El paquete vuelve a estado \`IN_DEPOSIT\` (disponible para nueva venta)
- Si el paquete está vinculado a un delivery, se desvincula automáticamente
- Si el delivery queda vacío, se elimina
- El monto de la venta se recalcula automáticamente
- Si la venta queda sin paquetes ni items extra, se elimina completamente

**Validaciones:**
- El paquete debe pertenecer a la venta especificada
- El paquete no puede estar en estado \`DELIVERED\`
- La venta no puede tener pagos verificados (\`paid = true\`)

**Respuestas posibles:**
- \`{ status: 'UPDATED', message: '...' }\` - Paquete removido, venta actualizada
- \`{ status: 'DELETED', message: '...' }\` - Paquete removido, venta eliminada (quedó vacía)`,
  })
  @ApiParam({
    name: 'saleId',
    description: 'ID de la venta',
    type: 'string',
  })
  @ApiParam({
    name: 'packageId',
    description: 'ID del paquete a remover',
    type: 'string',
  })
  @ApiResponse({
    status: 200,
    description: 'Paquete removido exitosamente',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['UPDATED', 'DELETED'] },
        message: { type: 'string' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Error de validación: paquete ya entregado o venta ya pagada',
  })
  @ApiResponse({
    status: 404,
    description: 'Paquete no encontrado en la venta especificada',
  })
  removePackageFromSale(
    @Param('saleId') saleId: string,
    @Param('packageId') packageId: string,
    @Req() req: Request & { user: User },
  ) {
    return this.salesRollbackService.revertPackageFromSale(packageId, saleId, req.user);
  }

  @Get()
  @RequirePermissions(P.SALE_GET)
  findAll(@Query() params: SalesListDto) {
    return this.salesService.findAll(params);
  }

  @Get('/orders')
  @RequirePermissions(P.SALE_GET, P.PACKAGE_UPDATE_STATE, P.PACKAGE_GET)
  getPendingOrders() {
    return this.salesService.getPendingOrders();
  }

  @Get(':id')
  @RequirePermissions(P.SALE_GET)
  findOne(@Param('id') id: string) {
    return this.salesService.findOne(id);
  }
}
