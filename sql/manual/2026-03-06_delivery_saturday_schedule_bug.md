# Bug de agenda de delivery en sábado

Fecha: 2026-03-06

## Resumen

Se reportó un bug en la autogestión de deliveries: al crear un pedido para el sábado 2026-03-07, el flujo avanzaba normalmente, pero al verificar el estado del delivery se observaba que la fecha guardada era el lunes 2026-03-09.

## Alcance

Afecta el cálculo de `scheduleDate` cuando el delivery es solicitado por el cliente (`requestedByCustomer = true`).

Código involucrado:

- `src/deliveries/deliveries.repository.ts`
- `src/common/utils/business-days.util.ts`

## Regla de negocio esperada

La documentación del módulo ya definía que los deliveries de autogestión deben permitirse en días hábiles de lunes a sábado, excluyendo feriados.

Referencias en código:

- `src/deliveries/dtos/create-delivery.dto.ts`
- `src/sales/dto/create-sale.dto.ts`
- `src/sales/sales.controller.ts`

## Situación actual verificada

Se verificó que el comportamiento defectuoso existía en la lógica actual.

Flujo relevante:

1. `DeliveriesRepository.create()` recibe `scheduleDate`.
2. Si `requestedByCustomer = true`, llama a `isBusinessDay()`.
3. Si la fecha no es hábil, llama a `getNextBusinessDay()`.
4. El sábado 2026-03-07 se clasificaba como no hábil, por lo que la fecha se movía al lunes 2026-03-09.

## Causa raíz

La función `isBusinessDay()` usaba `isWeekend(date)` de `date-fns`.

Eso marca como fin de semana tanto sábado como domingo. Sin embargo, la regla del negocio para autogestión permite lunes a sábado y solo bloquea domingos y feriados.

En consecuencia:

- sábado era tratado erróneamente como no hábil;
- `getNextBusinessDay()` avanzaba al siguiente día hábil;
- desde sábado 2026-03-07 el siguiente día hábil resultaba lunes 2026-03-09.

## Corrección aplicada

Se ajustó `src/common/utils/business-days.util.ts` para que:

- sábado sea considerado día hábil;
- domingo continúe bloqueado;
- la comparación de feriados se haga también en timezone `America/Asuncion`.

Cambio conceptual:

- antes: no hábil = cualquier `weekend` o feriado;
- ahora: no hábil = domingo o feriado.

## Testing realizado

Se siguió TDD para validar el cambio.

Prueba agregada:

- `src/common/utils/business-days.util.spec.ts`

Casos cubiertos:

1. sábado `2026-03-07` debe ser día hábil;
2. domingo `2026-03-08` no debe ser día hábil y debe moverse a lunes `2026-03-09`;
3. el rango horario de sábado entre `09:00` y `12:00` debe seguir siendo válido.

Resultados:

- `npm test -- src/common/utils/business-days.util.spec.ts --runInBand`
  - antes del fix: falló, confirmando el bug;
  - después del fix: pasó.
- `npm run build`
  - compilación correcta.

## Archivos modificados

- `src/common/utils/business-days.util.ts`
- `src/common/utils/business-days.util.spec.ts`

## Impacto esperado luego del fix

Cuando un cliente programe un delivery para el sábado 2026-03-07, la fecha debe mantenerse en sábado, siempre que:

- no sea feriado configurado en la tabla `holidays`;
- el horario solicitado respete la ventana permitida para sábados (`09:00` a `12:00`).

## Riesgos y consideraciones

- El cambio impacta cualquier flujo que reutilice `isBusinessDay()` o `getNextBusinessDay()`.
- Esto es consistente con la regla de negocio ya documentada en deliveries y sales.
- Si en el futuro cambia la política de días hábiles, la fuente de verdad debería centralizarse en esta utilidad y en sus tests.

## Recomendación adicional

Agregar una prueba de integración o e2e que cubra el flujo completo de creación de sale/delivery con `requestedByCustomer = true`, para evitar regresiones entre DTO, servicio, repositorio y persistencia.
