import { IsBoolean, IsIn, IsOptional } from 'class-validator';

export class ChangePostStatusDto {
  @IsIn(['draft', 'schedule'])
  status: 'draft' | 'schedule';

  // explicit opt-in to publish an already published post again
  @IsOptional()
  @IsBoolean()
  republish?: boolean;
}
