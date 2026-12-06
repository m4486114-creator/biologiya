import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class InternalPartDto {
  @IsString()
  id!: string;

  @IsString()
  meshName!: string;

  @IsString()
  nameUz!: string;

  @IsString()
  nameLatin!: string;

  @IsString()
  descriptionUz!: string;

  @IsString()
  functionUz!: string;
}

export class OrganConnectionDto {
  @IsString()
  targetSlug!: string;

  @IsString()
  targetNameUz!: string;

  @IsString()
  relationUz!: string;
}

export class CameraFocusDto {
  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(3)
  @IsNumber({}, { each: true })
  position!: [number, number, number];

  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(3)
  @IsNumber({}, { each: true })
  target!: [number, number, number];

  @IsNumber()
  zoomDistance!: number;
}

export class CreateOrganDto {
  @IsString()
  @MinLength(2)
  slug!: string;

  @IsString()
  meshId!: string;

  @IsString()
  nameUz!: string;

  @IsString()
  nameLatin!: string;

  @IsString()
  systemSlug!: string;

  @IsString()
  locationUz!: string;

  @IsString()
  functionUz!: string;

  @IsString()
  howItWorksUz!: string;

  @IsString()
  compositionUz!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrganConnectionDto)
  @IsOptional()
  connectionsUz?: OrganConnectionDto[];

  @IsString()
  modelUrl!: string;

  @IsString()
  animationUrl!: string;

  @IsString()
  animationName!: string;

  @IsString()
  animationDescriptionUz!: string;

  @ValidateNested()
  @Type(() => CameraFocusDto)
  cameraFocus!: CameraFocusDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InternalPartDto)
  @IsOptional()
  internalParts?: InternalPartDto[];

  @IsNumber()
  @IsOptional()
  order?: number;
}

