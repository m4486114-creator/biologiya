import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type OtpCodeDocument = HydratedDocument<OtpCode>;

@Schema({ timestamps: true })
export class OtpCode {
  @Prop({ required: true, index: true, trim: true })
  phone!: string;

  @Prop({ required: true })
  codeHash!: string;

  @Prop({ required: true, index: { expires: 0 } })
  expiresAt!: Date;

  @Prop({ default: 0 })
  attempts!: number;

  @Prop({ default: 5 })
  maxAttempts!: number;

  @Prop({ default: false })
  used!: boolean;

  @Prop()
  usedAt?: Date;

  @Prop({ required: true })
  lastSentAt!: Date;

  @Prop({ default: 1 })
  sendCount!: number;

  @Prop({ default: '' })
  ip!: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const OtpCodeSchema = SchemaFactory.createForClass(OtpCode);

