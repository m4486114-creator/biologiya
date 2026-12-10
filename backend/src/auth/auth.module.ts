import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminGuard, SessionGuard } from './auth.guard.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { EskizSmsService } from './eskiz-sms.service.js';
import { OtpCode, OtpCodeSchema } from './schemas/otp-code.schema.js';
import { User, UserSchema } from './schemas/user.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: OtpCode.name, schema: OtpCodeSchema },
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, EskizSmsService, SessionGuard, AdminGuard],
  exports: [AuthService, EskizSmsService, SessionGuard, AdminGuard],
})
export class AuthModule {}
