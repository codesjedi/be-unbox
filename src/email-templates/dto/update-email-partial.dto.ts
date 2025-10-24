import { EmailPartial } from "../model/email-partial.model";
import { PartialType, OmitType } from "@nestjs/swagger";

export class UpdateEmailPartialDto extends PartialType(OmitType(EmailPartial, ['id'])) {}
