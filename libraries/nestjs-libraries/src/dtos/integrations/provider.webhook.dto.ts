import { IsString, MaxLength } from 'class-validator';

// A platform's publishing webhook (POST /public/integrations/:identifier/webhook).
// The body is not validated here: the provider checks the raw body's
// signature before reading it.
export class ProviderWebhookParamsDto {
  @IsString()
  @MaxLength(64)
  identifier: string;
}
