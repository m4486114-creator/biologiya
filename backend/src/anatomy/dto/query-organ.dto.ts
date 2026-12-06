import { IsOptional, IsString } from 'class-validator';

export class QueryOrganDto {
  @IsOptional()
  @IsString()
  system?: string;

  @IsOptional()
  @IsString()
  search?: string;
}

