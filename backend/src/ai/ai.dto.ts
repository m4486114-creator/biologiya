import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SelectedOrganContextDto {
  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  nameUz?: string;

  @IsOptional()
  @IsString()
  nameLatin?: string;

  @IsOptional()
  @IsString()
  functionUz?: string;

  @IsOptional()
  @IsString()
  locationUz?: string;
}

export class AiHistoryItemDto {
  @IsIn(['user', 'model'])
  role!: 'user' | 'model';

  @IsString()
  @MaxLength(1500)
  text!: string;
}

export class AskAiDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1500)
  question!: string;

  @IsOptional()
  @IsIn(['uz', 'ru', 'en'])
  lang?: 'uz' | 'ru' | 'en';

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => SelectedOrganContextDto)
  selectedOrgan?: SelectedOrganContextDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AiHistoryItemDto)
  history?: AiHistoryItemDto[];
}

export class TtsAiDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1500)
  text!: string;

  @IsOptional()
  @IsIn(['Kore', 'Aoede', 'Puck', 'Charon', 'Fenrir'])
  voiceName?: 'Kore' | 'Aoede' | 'Puck' | 'Charon' | 'Fenrir';
}

