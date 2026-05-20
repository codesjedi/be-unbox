> **[DEPRECATED 2026-05-20]** Esta resolución resultó incorrecta. `cliente.codigo` es el código de la cuenta de integración IFSPLUS (UB27779), no el destinatario real. Ver `docs/2026-05-20-helga-cliente-codigo-misassignment-fix.md`.

# Resolucion UB desde cliente.codigo en Helga

Fecha: 2026-05-12

## Contexto

La auditoria de `POST /helga` detecto un caso real sin asociacion cliente-paquete:

- `tracking`: `4203318215369200190156956305467307`
- `codigo_cliente`: `UB CAROL HASENGRUBER`
- `cliente.codigo`: `UB27779`
- usuario `UB27779`: existente y activo

El problema no era ausencia de usuario. La fuente historica `codigo_cliente` contenia texto sin numero UB parseable, mientras que el payload completo si traia el codigo canonico dentro de `cliente.codigo`.

## Comportamiento Implementado

El webhook ahora resuelve el UB en este orden:

1. `codigo_cliente`, cuando contiene un UB valido.
2. `cliente.codigo`, solo cuando `codigo_cliente` no contiene un UB valido.

No se agrego resolucion por nombre, username ni busqueda difusa. El cambio solo usa un campo estructurado del payload de Helga.

## Auditoria

La tabla `helga_webhook_audits` agrega:

- `normalized_ub_code_source`: fuente que produjo `normalized_ub_code`.

Valores posibles:

- `CODIGO_CLIENTE`
- `CLIENTE_CODIGO`

El script `npm run helga:audit:inspect` ahora imprime tambien `normalizedUbCodeSource`.

## Resultado Esperado

Para payloads como:

```json
{
  "tracking": "4203318215369200190156956305467307",
  "codigo_cliente": "UB CAROL HASENGRUBER",
  "cliente": {
    "codigo": "UB27779",
    "username": "IFSPLUS"
  }
}
```

El webhook debe:

- normalizar `UB27779`;
- buscar `users.code = 'UB27779'`;
- crear o actualizar el paquete con `customer_id` del usuario resuelto;
- cerrar auditoria como `LINKED` si el usuario existe y esta activo;
- registrar `normalized_ub_code_source = CLIENTE_CODIGO`.

## Validacion

Tests focalizados:

```bash
npm test -- src/helga --runInBand
```

Build backend:

```bash
npm run build
```
