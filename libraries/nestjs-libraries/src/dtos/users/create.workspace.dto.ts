import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

// Tidlly: a new workspace on the current workspace's plan (POST /user/workspaces)
export class CreateWorkspaceDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  // something besides spaces
  @Matches(/\S/)
  name: string;
}
