# Auditoria de Webhooks Helga

Fecha: 2026-05-10

## Objetivo

Persistir cada `POST /helga` con su payload real y el resultado de procesamiento para diagnosticar casos donde un paquete no queda asociado a un cliente (`packages.customer_id`).

Esta iteracion no cambia la logica de reconocimiento cliente-paquete. Solo agrega evidencia persistente para analizar datos reales antes de ajustar el resolver de codigos UB.

## Tabla

Modelo Prisma: `HelgaWebhookAudit`

Tabla: `helga_webhook_audits`

Campos principales:

- `payload`: JSON completo recibido por `POST /helga`.
- `request_ip`, `user_agent`, `x_forwarded_for`, `content_type`: metadata segura de request.
- `tracking`, `raw_client_code`, `normalized_ub_code`, `normalized_ub_code_source`: datos usados para resolver el cliente y fuente que produjo el UB normalizado.
- `package_id`, `package_customer_id`, `resolved_user_id`: resultado de la relacion paquete-cliente.
- `processing_status`: `RECEIVED`, `PROCESSED`, `FAILED`.
- `relationship_status`: `LINKED`, `LINKED_INACTIVE_USER`, `NOT_LINKED_CODE_NOT_RESOLVED`, `NOT_LINKED_USER_NOT_FOUND`, `ERROR`.
- `notification_status`: `SENT`, `FAILED`, `SKIPPED_EXISTING_PACKAGE`, `SKIPPED_USER_NOT_LINKED`, `SKIPPED_INACTIVE_USER`, `SKIPPED_PROCESSING_ERROR`.
- `error_message`, `processed_at`, `created_at`, `updated_at`.

## Flujo De Datos

1. `HelgaController` recibe `POST /helga`, arma `requestInfo` y deja de loguear el payload completo.
2. `WebhookService` calcula `rawClientCode` y `normalizedUbCode`.
3. `HelgaWebhookAuditService.start()` crea la auditoria en estado `RECEIVED`.
4. El webhook conserva el flujo actual: busca `users.code`, hace upsert de paquete, gestiona notificacion y dispara sincronizacion de imagenes.
5. `HelgaWebhookAuditService.complete()` guarda el outcome observable.
6. Si el procesamiento falla dentro del bloque actual del webhook, `HelgaWebhookAuditService.fail()` marca la auditoria como `FAILED`.

## Diagnostico

Script:

```bash
npm run helga:audit:inspect -- --days=7
```

Para CSV sin encabezado de `npm`, usar:

```bash
npm run --silent helga:audit:inspect -- --days=7
```

Filtros:

```bash
npm run helga:audit:inspect -- --tracking=GF123
npm run helga:audit:inspect -- --relationship=NOT_LINKED_USER_NOT_FOUND
npm run helga:audit:inspect -- --processing=FAILED
npm run helga:audit:inspect -- --days=30 --limit=200
```

El script imprime CSV con:

```text
createdAt,tracking,rawClientCode,normalizedUbCode,normalizedUbCodeSource,relationshipStatus,notificationStatus,packageId,resolvedUserId,errorMessage
```

## Retencion Y PII

La retencion por defecto es 90 dias. Esta auditoria guarda el payload completo de Helga de forma intencional para diagnostico, por lo que puede contener datos personales o URLs de imagenes enviadas por el proveedor. No se expone por API ni UI en esta iteracion; la consulta inicial es por DB/script operativo.

Variable:

```bash
HELGA_WEBHOOK_AUDIT_RETENTION_DAYS=90
```

La operacion de cleanup elimina filas con `created_at` anterior a la ventana configurada. Se ejecuta al levantar el modulo de auditoria y luego cada 24 horas desde `HelgaWebhookAuditService`. Esta iteracion no habilita `ScheduleModule.forRoot()` para evitar activar otros crons existentes del backend.

## Validacion Local

Puertos a evitar: `5432`, `3000`, `2001`.

Usar:

```bash
cd /Users/enrique/code/vextar/unbox/be-unbox
docker compose up -d db
DATABASE_URL='postgres://admin:password@127.0.0.1:5433/unbox-development?schema=public' npm run db:seed
DATABASE_URL='postgres://admin:password@127.0.0.1:5433/unbox-development?schema=public' HTTP_PORT=2002 npm run start:dev
```

Frontend:

```bash
cd /Users/enrique/code/vextar/unbox/fe-unbox-backoffice
NEXT_PUBLIC_API_HOST='http://localhost:2002/api/v1' NEXT_PUBLIC_SOCKET_HOST='http://localhost:2002/api/v1' PORT=3001 npm run dev
```

Webhook de prueba:

```bash
curl -X POST 'http://127.0.0.1:2002/api/v1/helga' \
  -H 'Content-Type: application/json' \
  -d '{"tracking":"GF-AUDIT-001","codigo_cliente":"SEBASTIAN VELAZQUEZ UB52389","descripcion":"ACCESORIOS","peso":"0.3"}'
```

Luego inspeccionar:

```bash
cd /Users/enrique/code/vextar/unbox/be-unbox
DATABASE_URL='postgres://admin:password@127.0.0.1:5433/unbox-development?schema=public' npm run helga:audit:inspect -- --tracking=GF-AUDIT-001
```
