import { Provider } from "../model/provider.model";
import { OmitType } from "@nestjs/swagger";

export class CreateProviderDto extends OmitType(Provider, ['id']) { }
