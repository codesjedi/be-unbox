import { User } from '@prisma/client';

export interface WhatsappTemplateComponent {
  type: 'body';
  parameters: {
    type: 'text';
    [key: string]: any;
  }[];
}

export interface SendTemplateOptions {
  phoneNumber: string;
  templateName: AvailableWhatsappTemplates;
  components: WhatsappTemplateComponent[];
  sentBy: User;
}

export type AvailableWhatsappTemplates =
  | 'pkgs_asuncion'
  | 'pkgs_arrived'
  | 'pkgs_arrived_breakdown'
  | 'pkgs_arrived_auto_delivery'
  | 'recordatorio_paquetes_a_retirar';

export const templateLanguage: { [key in AvailableWhatsappTemplates]: string } =
{
  pkgs_asuncion: 'en',
  pkgs_arrived: 'es',
  pkgs_arrived_breakdown: 'es',
  pkgs_arrived_auto_delivery: 'es_AR',
  recordatorio_paquetes_a_retirar: 'es',
};
