import { IsBoolean, IsDefined, IsOptional, IsString } from 'class-validator';

export class ConnectIntegrationDto {
  @IsString()
  @IsDefined()
  state: string;

  @IsString()
  @IsDefined()
  code: string;

  @IsString()
  @IsDefined()
  timezone: string;

  @IsString()
  @IsOptional()
  refresh?: string;

  // The error the platform sent back to the callback instead of a code
  @IsString()
  @IsOptional()
  error?: string;

  // the person read where the channel goes and chose to continue
  @IsBoolean()
  @IsOptional()
  confirmed?: boolean;
}
