import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type OrganDocument = HydratedDocument<Organ>;

@Schema({ _id: false })
export class InternalPart {
  @Prop({ required: true })
  id!: string;

  @Prop({ required: true })
  meshName!: string;

  @Prop({ required: true })
  nameUz!: string;

  @Prop({ required: true })
  nameLatin!: string;

  @Prop({ required: true })
  descriptionUz!: string;

  @Prop({ required: true })
  functionUz!: string;
}

@Schema({ _id: false })
export class OrganConnection {
  @Prop({ required: true })
  targetSlug!: string;

  @Prop({ required: true })
  targetNameUz!: string;

  @Prop({ required: true })
  relationUz!: string;
}

@Schema({ _id: false })
export class CameraFocus {
  @Prop({ type: [Number], required: true })
  position!: [number, number, number];

  @Prop({ type: [Number], required: true })
  target!: [number, number, number];

  @Prop({ required: true, default: 1.5 })
  zoomDistance!: number;
}

@Schema({ timestamps: true, collection: 'organs' })
export class Organ {
  @Prop({ required: true, unique: true, index: true })
  slug!: string;

  @Prop({ required: true })
  meshId!: string;

  @Prop({ required: true })
  nameUz!: string;

  @Prop({ required: true })
  nameLatin!: string;

  @Prop({ required: true, index: true })
  systemSlug!: string;

  @Prop({ required: true })
  locationUz!: string;

  @Prop({ required: true })
  functionUz!: string;

  @Prop({ required: true })
  howItWorksUz!: string;

  @Prop({ required: true })
  compositionUz!: string;

  @Prop({ type: [OrganConnection], default: [] })
  connectionsUz!: OrganConnection[];

  @Prop({ required: true })
  modelUrl!: string;

  @Prop({ required: true })
  animationUrl!: string;

  @Prop({ required: true })
  animationName!: string;

  @Prop({ required: true })
  animationDescriptionUz!: string;

  @Prop({ type: CameraFocus, required: true })
  cameraFocus!: CameraFocus;

  @Prop({ type: [InternalPart], default: [] })
  internalParts!: InternalPart[];

  @Prop({ required: true, default: 0 })
  order!: number;
}

export const OrganSchema = SchemaFactory.createForClass(Organ);

