import { PrismaClient } from '@prisma/client';

export async function seedEmailTemplates(prisma: PrismaClient) {
  // Plantilla para notificación de eliminación de paquetes
  const packageDeletedTemplate = await prisma.emailTemplate.upsert({
    where: { slug: 'package-deleted' },
    create: {
      slug: 'package-deleted',
      name: 'Notificación de Eliminación de Paquete',
      subject: 'Paquete Eliminado - {{trackingId}}',
      body: `
      <!-- Content -->
      <div class='content'>
        <div style='background-color: #fee2e2; color: #991b1b; padding: 12px 20px; border-radius: 8px; margin-bottom: 25px; text-align: center; font-weight: 600;'>
          ⚠️ Paquete Eliminado
        </div>

        <h1 class='main-title'>Notificación de Eliminación</h1>
        <p class='subtitle'>
          Se ha eliminado un paquete del sistema. A continuación los detalles:
        </p>

        <!-- Package Details -->
        <div style='background-color: #f9fafb; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #db2777;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información del Paquete</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Número de Seguimiento:</span>
            <span style='background-color: #db2777; color: white; padding: 4px 12px; border-radius: 6px; font-family: "Courier New", monospace; font-size: 13px; letter-spacing: 1px;'>{{trackingId}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Descripción:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageDescription}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Peso:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageWeight}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Estado:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageStatus}}</span>
          </div>
          
          {{#if providerName}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Proveedor:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{providerName}}</span>
          </div>
          {{/if}}
        </div>

        {{#if customer}}
        <!-- Customer Information -->
        <div style='background-color: #eff6ff; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #3b82f6;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información del Cliente</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Nombre:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customer}}</span>
          </div>
          
          {{#if customerCode}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Código:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customerCode}}</span>
          </div>
          {{/if}}
          
          {{#if customerEmail}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Email:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customerEmail}}</span>
          </div>
          {{/if}}
        </div>
        {{/if}}

        {{#if normalPrice}}
        <!-- Price Information -->
        <div style='background-color: #fffbeb; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #f59e0b;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información de Precios</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if discountPrice}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Precio Normal:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{normalPrice}}</span>
          </div>
          
          {{#if discountPrice}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Precio con Descuento:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{discountPrice}}</span>
          </div>
          {{/if}}
        </div>
        {{/if}}

        <!-- Deletion Information -->
        <div style='background-color: #fce7f3; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #ec4899;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información de Eliminación</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Fecha y Hora:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{deletedAt}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if deletedByCode}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Eliminado por:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{deletedBy}}</span>
          </div>
          
          {{#if deletedByCode}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if deletedByEmail}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Código del Usuario:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{deletedByCode}}</span>
          </div>
          {{/if}}
          
          {{#if deletedByEmail}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Email del Usuario:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{deletedByEmail}}</span>
          </div>
          {{/if}}
        </div>

        <p style='color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px; line-height: 1.5;'>
          Este es un correo automático del sistema. Por favor, no responda a este mensaje.
        </p>
      </div>
      `.trim(),
      isActive: true,
    },
    update: {
      name: 'Notificación de Eliminación de Paquete',
      subject: 'Paquete Eliminado - {{trackingId}}',
      body: `
      <!-- Content -->
      <div class='content'>
        <div style='background-color: #fee2e2; color: #991b1b; padding: 12px 20px; border-radius: 8px; margin-bottom: 25px; text-align: center; font-weight: 600;'>
          ⚠️ Paquete Eliminado
        </div>

        <h1 class='main-title'>Notificación de Eliminación</h1>
        <p class='subtitle'>
          Se ha eliminado un paquete del sistema. A continuación los detalles:
        </p>

        <!-- Package Details -->
        <div style='background-color: #f9fafb; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #db2777;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información del Paquete</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Número de Seguimiento:</span>
            <span style='background-color: #db2777; color: white; padding: 4px 12px; border-radius: 6px; font-family: "Courier New", monospace; font-size: 13px; letter-spacing: 1px;'>{{trackingId}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Descripción:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageDescription}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Peso:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageWeight}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Estado:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageStatus}}</span>
          </div>
          
          {{#if providerName}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Proveedor:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{providerName}}</span>
          </div>
          {{/if}}
        </div>

        {{#if customer}}
        <!-- Customer Information -->
        <div style='background-color: #eff6ff; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #3b82f6;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información del Cliente</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Nombre:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customer}}</span>
          </div>
          
          {{#if customerCode}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Código:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customerCode}}</span>
          </div>
          {{/if}}
          
          {{#if customerEmail}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Email:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customerEmail}}</span>
          </div>
          {{/if}}
        </div>
        {{/if}}

        {{#if normalPrice}}
        <!-- Price Information -->
        <div style='background-color: #fffbeb; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #f59e0b;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información de Precios</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if discountPrice}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Precio Normal:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{normalPrice}}</span>
          </div>
          
          {{#if discountPrice}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Precio con Descuento:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{discountPrice}}</span>
          </div>
          {{/if}}
        </div>
        {{/if}}

        <!-- Deletion Information -->
        <div style='background-color: #fce7f3; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #ec4899;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información de Eliminación</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Fecha y Hora:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{deletedAt}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if deletedByCode}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Eliminado por:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{deletedBy}}</span>
          </div>
          
          {{#if deletedByCode}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if deletedByEmail}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Código del Usuario:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{deletedByCode}}</span>
          </div>
          {{/if}}
          
          {{#if deletedByEmail}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Email del Usuario:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{deletedByEmail}}</span>
          </div>
          {{/if}}
        </div>

        <p style='color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px; line-height: 1.5;'>
          Este es un correo automático del sistema. Por favor, no responda a este mensaje.
        </p>
      </div>
      `.trim(),
    },
  });

  console.log(`- Email template 'package-deleted' created/updated successfully`);

  const packageAdditionalCostTemplate = await prisma.emailTemplate.upsert({
    where: { slug: 'package-additional-cost' },
    create: {
      slug: 'package-additional-cost',
      name: 'Notificación de Costo Adicional de Paquete',
      subject: 'Costo Adicional Agregado - {{trackingId}}',
      body: `
      <!-- Content -->
      <div class='content'>
        <div style='background-color: #fef3c7; color: #92400e; padding: 12px 20px; border-radius: 8px; margin-bottom: 25px; text-align: center; font-weight: 600;'>
          💰 Costo Adicional Agregado
        </div>

        <h1 class='main-title'>Notificación de Costo Adicional</h1>
        <p class='subtitle'>
          Se ha agregado un costo adicional a un paquete. A continuación los detalles:
        </p>

        <!-- Package Details -->
        <div style='background-color: #f9fafb; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #3b82f6;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información del Paquete</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Número de Seguimiento:</span>
            <span style='background-color: #3b82f6; color: white; padding: 4px 12px; border-radius: 6px; font-family: "Courier New", monospace; font-size: 13px; letter-spacing: 1px;'>{{trackingId}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Descripción:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageDescription}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Peso:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageWeight}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if providerName}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Estado:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageStatus}}</span>
          </div>
          
          {{#if providerName}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Proveedor:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{providerName}}</span>
          </div>
          {{/if}}
        </div>

        {{#if customer}}
        <!-- Customer Information -->
        <div style='background-color: #eff6ff; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #3b82f6;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información del Cliente</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Nombre:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customer}}</span>
          </div>
          
          {{#if customerCode}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Código:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customerCode}}</span>
          </div>
          {{/if}}
          
          {{#if customerEmail}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Email:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customerEmail}}</span>
          </div>
          {{/if}}
        </div>
        {{/if}}

        {{#if additionalCostDescription}}
        <!-- Additional Cost Information -->
        <div style='background-color: #fffbeb; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #f59e0b;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información del Costo Adicional</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Descripción:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostDescription}}</span>
          </div>
          
          {{#if additionalCostUsd}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Costo (USD):</span>
            <span style='color: #1f2937; font-weight: 600; font-size: 16px;'>{{additionalCostUsd}}</span>
          </div>
          {{/if}}
          
          {{#if additionalCostPyg}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Costo (PYG):</span>
            <span style='color: #1f2937; font-weight: 600; font-size: 16px;'>{{additionalCostPyg}}</span>
          </div>
          {{/if}}
          
          {{#if additionalCostExchange}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if additionalCostCreatedAt}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Tasa de Cambio:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostExchange}} PYG/USD</span>
          </div>
          {{/if}}
          
          {{#if additionalCostCreatedAt}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Fecha y Hora:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostCreatedAt}}</span>
          </div>
          {{/if}}
        </div>
        {{/if}}

        {{#if additionalCostCreatedBy}}
        <!-- Created By Information -->
        <div style='background-color: #fce7f3; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #ec4899;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información de Creación</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if additionalCostCreatedByCode}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Creado por:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostCreatedBy}}</span>
          </div>
          
          {{#if additionalCostCreatedByCode}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if additionalCostCreatedByEmail}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Código del Usuario:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostCreatedByCode}}</span>
          </div>
          {{/if}}
          
          {{#if additionalCostCreatedByEmail}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Email del Usuario:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostCreatedByEmail}}</span>
          </div>
          {{/if}}
        </div>
        {{/if}}

        <p style='color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px; line-height: 1.5;'>
          Este es un correo automático del sistema. Por favor, no responda a este mensaje.
        </p>
      </div>
      `.trim(),
      isActive: true,
    },
    update: {
      name: 'Notificación de Costo Adicional de Paquete',
      subject: 'Costo Adicional Agregado - {{trackingId}}',
      body: `
      <!-- Content -->
      <div class='content'>
        <div style='background-color: #fef3c7; color: #92400e; padding: 12px 20px; border-radius: 8px; margin-bottom: 25px; text-align: center; font-weight: 600;'>
          💰 Costo Adicional Agregado
        </div>

        <h1 class='main-title'>Notificación de Costo Adicional</h1>
        <p class='subtitle'>
          Se ha agregado un costo adicional a un paquete. A continuación los detalles:
        </p>

        <!-- Package Details -->
        <div style='background-color: #f9fafb; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #3b82f6;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información del Paquete</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Número de Seguimiento:</span>
            <span style='background-color: #3b82f6; color: white; padding: 4px 12px; border-radius: 6px; font-family: "Courier New", monospace; font-size: 13px; letter-spacing: 1px;'>{{trackingId}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Descripción:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageDescription}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Peso:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageWeight}}</span>
          </div>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if providerName}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Estado:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{packageStatus}}</span>
          </div>
          
          {{#if providerName}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Proveedor:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{providerName}}</span>
          </div>
          {{/if}}
        </div>

        {{#if customer}}
        <!-- Customer Information -->
        <div style='background-color: #eff6ff; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #3b82f6;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información del Cliente</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Nombre:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customer}}</span>
          </div>
          
          {{#if customerCode}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Código:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customerCode}}</span>
          </div>
          {{/if}}
          
          {{#if customerEmail}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Email:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{customerEmail}}</span>
          </div>
          {{/if}}
        </div>
        {{/if}}

        {{#if additionalCostDescription}}
        <!-- Additional Cost Information -->
        <div style='background-color: #fffbeb; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #f59e0b;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información del Costo Adicional</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Descripción:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostDescription}}</span>
          </div>
          
          {{#if additionalCostUsd}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Costo (USD):</span>
            <span style='color: #1f2937; font-weight: 600; font-size: 16px;'>{{additionalCostUsd}}</span>
          </div>
          {{/if}}
          
          {{#if additionalCostPyg}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Costo (PYG):</span>
            <span style='color: #1f2937; font-weight: 600; font-size: 16px;'>{{additionalCostPyg}}</span>
          </div>
          {{/if}}
          
          {{#if additionalCostExchange}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if additionalCostCreatedAt}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Tasa de Cambio:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostExchange}} PYG/USD</span>
          </div>
          {{/if}}
          
          {{#if additionalCostCreatedAt}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Fecha y Hora:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostCreatedAt}}</span>
          </div>
          {{/if}}
        </div>
        {{/if}}

        {{#if additionalCostCreatedBy}}
        <!-- Created By Information -->
        <div style='background-color: #fce7f3; border-radius: 12px; padding: 25px; margin: 30px 0; border-left: 4px solid #ec4899;'>
          <h3 style='color: #1f2937; font-size: 18px; font-weight: 600; margin-top: 0; margin-bottom: 20px;'>Información de Creación</h3>
          
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if additionalCostCreatedByCode}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Creado por:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostCreatedBy}}</span>
          </div>
          
          {{#if additionalCostCreatedByCode}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0; {{#if additionalCostCreatedByEmail}}border-bottom: 1px solid #e5e7eb;{{/if}}'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Código del Usuario:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostCreatedByCode}}</span>
          </div>
          {{/if}}
          
          {{#if additionalCostCreatedByEmail}}
          <div style='display: flex; justify-content: space-between; align-items: center; padding: 12px 0;'>
            <span style='font-weight: 600; color: #374151; font-size: 14px;'>Email del Usuario:</span>
            <span style='color: #1f2937; font-weight: 500; font-size: 14px;'>{{additionalCostCreatedByEmail}}</span>
          </div>
          {{/if}}
        </div>
        {{/if}}

        <p style='color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px; line-height: 1.5;'>
          Este es un correo automático del sistema. Por favor, no responda a este mensaje.
        </p>
      </div>
      `.trim(),
    },
  });

  console.log(`- Email template 'package-additional-cost' created/updated successfully`);
  return packageAdditionalCostTemplate;
}
