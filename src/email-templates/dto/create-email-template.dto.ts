import { EmailTemplate } from "../model/email-template.model";
import { OmitType } from "@nestjs/swagger";

export class CreateEmailTemplateDto extends OmitType(EmailTemplate, ['id', 'createdAt', 'isActive']) {}
