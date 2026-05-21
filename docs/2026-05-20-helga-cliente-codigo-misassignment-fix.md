# Fix: Misasignación de paquetes Helga a UB27779

Fecha: 2026-05-20

## Problema

Paquetes recibidos vía `POST /helga` quedaban vinculados incorrectamente al usuario **UB27779 (Raul Esteban Burro / IFSPLUS)** cuando el campo `codigo_cliente` del payload no contenía un `UB<número>` parseable.

## Causa Raíz

Commit `1c17643` (2026-05-12) introdujo un fallback en `WebhookService.resolveUbCode`: cuando `normalizeUbCode(data.codigo_cliente)` devuelve `null`, usaba `data.cliente.codigo` como segunda fuente.

El error conceptual: `cliente.codigo` **no es el destinatario del paquete**. Es el código UB de la cuenta de integración de Helga (IFSPLUS), que en producción es siempre `UB27779`. Todos los payloads de Helga llevan `cliente: { username: 'IFSPLUS', codigo: 'UB27779' }`.

Casos afectados (columna `normalizedUbCodeSource = CLIENTE_CODIGO` en `helga_webhook_audits`):
- Código escrito como nombre: `"MARIA JOSE FANEGA UB"` → UB27779 ❌
- Tracking como código: `"GFUS01050492612609"` → UB27779 ❌
- Nombre sin número: `"UB CAROL HASENGRUBER"` → UB27779 ❌

Casos correctos no afectados (`source = CODIGO_CLIENTE`):
- `"UB52068 VICTOR GONZALEZ"` → UB52068 ✅
- `"UB46338"` → UB46338 ✅

## Ventana de impacto

2026-05-12 al 2026-05-20 (8 días). Todos los paquetes mal asignados tienen `helga_webhook_audits.normalized_ub_code_source = 'CLIENTE_CODIGO'`.

## Cambios Realizados

### Backend

**`src/helga/webhook.service.ts`** — Eliminado el bloque de fallback a `data.cliente?.codigo` en `resolveUbCode`. El método ahora solo resuelve desde `data.codigo_cliente`.

**`src/helga/helga-webhook-audit.service.ts`** — Nuevo método `findByPackage(packageId, trackingId)` que retorna los audits de un paquete por `packageId` OR `tracking`, con límite de 50 registros.

**`src/packages/packages.controller.ts`** — Nuevo endpoint `GET /packages/:id/helga-audits` protegido por permiso `PACKAGE_HELGA_AUDIT_GET`.

**`src/auth/types/permissions.enum.ts`** y **`prisma/seeds/data/modules-permissions.ts`** — Agregado permiso `PACKAGE_HELGA_AUDIT_GET`.

**`prisma/schema.prisma`** — `@@index([packageId])` en `HelgaWebhookAudit` para optimizar la query por `packageId`.

### Frontend

Nueva sección **"Información de Helga"** en el detalle de paquete (`/packages/:id`):
- Badge de estado coloreado (verde/amarillo/rojo) según `relationshipStatus`.
- Filas: código recibido, código UB extraído, notificación enviada, fecha.
- Explicación en lenguaje simple para el operador.
- Alert de error si el procesamiento falló.
- Payload JSON crudo expandible via Dialog.
- Lista de envíos anteriores si hay múltiples webhooks para el mismo paquete.

## Remediación de datos pasados

Los paquetes mal asignados a UB27779 entre 2026-05-12 y 2026-05-20 pueden identificarse con:

```sql
SELECT
  hwa.tracking,
  hwa.raw_client_code,
  hwa.package_id,
  p.customer_id AS current_customer_id,
  u.code AS wrongly_assigned_code
FROM helga_webhook_audits hwa
JOIN packages p ON p.id = hwa.package_id
JOIN users u ON u.id = p.customer_id
WHERE hwa.normalized_ub_code_source = 'CLIENTE_CODIGO'
  AND hwa.created_at BETWEEN '2026-05-12' AND '2026-05-21'
  AND p.customer_id IS NOT NULL
ORDER BY hwa.created_at DESC;
```

Para desvincularlos (dejar `customer_id = null` para reasignación manual):

```sql
UPDATE packages p
SET customer_id = NULL, updated_at = NOW()
FROM helga_webhook_audits hwa
WHERE hwa.package_id = p.id
  AND hwa.normalized_ub_code_source = 'CLIENTE_CODIGO'
  AND hwa.created_at BETWEEN '2026-05-12' AND '2026-05-21'
  AND p.customer_id = '<uuid-de-UB27779>';
```

Reemplazar `<uuid-de-UB27779>` con el `id` real del usuario UB27779 antes de ejecutar. Correr primero en transacción con `ROLLBACK` para verificar el alcance.

## Verificación Post-Deploy

1. **Query de control** — debe retornar 0 nuevas filas por día:

```sql
SELECT COUNT(*) FROM helga_webhook_audits
WHERE normalized_ub_code_source = 'CLIENTE_CODIGO'
  AND created_at > NOW() - INTERVAL '1 day';
```

2. **Webhook de prueba** (con un `codigo_cliente` no parseable):

```bash
curl -X POST 'http://<host>/api/v1/helga' \
  -H 'Content-Type: application/json' \
  -d '{"tracking":"GF-VERIFY-001","codigo_cliente":"MARIA JOSE FANEGA UB","cliente":{"codigo":"UB27779","username":"IFSPLUS"},"descripcion":"ROPA","peso":"0.5"}'
```

Luego inspeccionar:

```bash
npm run helga:audit:inspect -- --tracking=GF-VERIFY-001
```

Resultado esperado: `normalizedUbCode=`, `normalizedUbCodeSource=`, `relationshipStatus=NOT_LINKED_CODE_NOT_RESOLVED`.

3. En el backoffice, el paquete `GF-VERIFY-001` debe mostrar la sección "Información de Helga" con badge rojo "No se pudo identificar al cliente".

## Archivos de Referencia

- Causa original: `docs/2026-05-12-helga-cliente-codigo-resolution.md` (DEPRECATED)
- Audit de webhooks: `docs/2026-05-10-helga-webhook-audit.md`
- Fix anterior de normalización: `docs/2026-04-07-webhook-codigo-cliente-fix.md`
