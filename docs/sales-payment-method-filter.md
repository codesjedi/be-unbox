# Sales payment method filter

## Resumen

Se agregó soporte backend para filtrar el listado de ventas por `paymentMethod` en `GET /api/v1/sales`.

## Implementado

- Se extendió `SalesListDto` para aceptar `paymentMethod`.
- Se aplicó el filtro en `SalesRepository.findAll()` usando `payments.some({ method })`.
- La semántica del filtro es por coincidencia parcial: la venta aparece si cualquiera de sus pagos usa el método solicitado.
- Se agregó validación para rechazar métodos de pago no soportados con `400 Bad Request`.
- Se cubrió el comportamiento con pruebas en `src/sales/sales.repository.spec.ts`.

## Flujo de datos

- El frontend envía `paymentMethod` en la query de `/sales`.
- El backend recibe el parámetro, valida el valor y arma el `where` de Prisma sobre `sale_payments`.
- La respuesta devuelve solo las ventas que coinciden con el método solicitado.

## Experiencia de usuario

- El filtro de método de pago deja de ser solo visual en frontend.
- Al seleccionar `Tarjeta`, `Transferencia` o `Efectivo`, el listado se reduce con datos filtrados desde backend.
