import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type BoneDocument = HydratedDocument<Bone>;

@Schema({ timestamps: true, collection: 'bones' })
export class Bone {
  @Prop({ required: true, unique: true, index: true })
  slug!: string;

  @Prop({ required: true, index: true })
  groupSlug!: string;

  @Prop({ required: true })
  groupNameUz!: string;

  @Prop({ required: true })
  meshId!: string;

  @Prop({ required: true })
  nameUz!: string;

  @Prop({ required: true })
  nameLatin!: string;

  @Prop({ required: true, default: 'markaziy' })
  side!: string;

  @Prop({ required: true })
  locationUz!: string;

  @Prop({ required: true })
  functionUz!: string;

  @Prop({ required: true })
  structureUz!: string;

  @Prop({ required: true })
  articulationsUz!: string;

  @Prop({ required: true })
  modelUrl!: string;

  @Prop({ required: true, default: 0 })
  order!: number;
}

export const BoneSchema = SchemaFactory.createForClass(Bone);

