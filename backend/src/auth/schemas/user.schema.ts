import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: true })
export class User {
  @Prop({ unique: true, sparse: true })
  googleId?: string;

  @Prop({ unique: true, sparse: true, lowercase: true, trim: true })
  email?: string;

  @Prop({ default: false })
  emailVerified!: boolean;

  @Prop({ unique: true, sparse: true, trim: true })
  phone?: string;

  @Prop({ default: false })
  phoneVerified!: boolean;

  @Prop()
  phoneVerifiedAt?: Date;

  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ default: '' })
  picture!: string;

  @Prop({ default: 'google' })
  provider!: string;

  @Prop({ type: [String], default: ['google'] })
  authProviders!: string[];

  @Prop({ enum: ['user', 'admin'], default: 'user' })
  role!: 'user' | 'admin';

  @Prop({ default: () => new Date() })
  lastLoginAt!: Date;

  @Prop({ default: () => new Date() })
  lastActiveAt!: Date;

  @Prop({ default: 1 })
  loginCount!: number;

  createdAt?: Date;
  updatedAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
