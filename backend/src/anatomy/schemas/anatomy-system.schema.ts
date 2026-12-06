import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AnatomySystemDocument = HydratedDocument<AnatomySystem>;

@Schema({ timestamps: true, collection: 'anatomy_systems' })
export class AnatomySystem {
  @Prop({ required: true, unique: true, index: true })
  slug!: string;

  @Prop({ required: true })
  nameUz!: string;

  @Prop({ required: true })
  nameLatin!: string;

  @Prop({ required: true })
  descriptionUz!: string;

  @Prop({ required: true, default: 4 })
  layerOrder!: number;

  @Prop({ required: true, default: '#38bdf8' })
  colorHex!: string;

  @Prop({ required: false })
  modelUrl?: string;
}

export const AnatomySystemSchema = SchemaFactory.createForClass(AnatomySystem);

