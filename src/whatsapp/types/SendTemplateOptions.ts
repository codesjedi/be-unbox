export type AvailableTemplates = 'pkgs_asuncion';

export interface WhatsappTemplateComponent {
  type: 'body';
  parameters: {
    type: 'text';
    [key: string]: any;
  }[];
}

export interface SendTemplateOptions {
  phoneNumber: string;
  templateName: AvailableTemplates;
  components: WhatsappTemplateComponent[];
}

export const templateLanguage: { [key in AvailableTemplates]: string } = {
  pkgs_asuncion: 'en',
};
