import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AnatomyController } from './anatomy.controller.js';
import { AnatomyService } from './anatomy.service.js';
import {
  AnatomySystem,
  AnatomySystemSchema,
} from './schemas/anatomy-system.schema.js';
import { Bone, BoneSchema } from './schemas/bone.schema.js';
import { Organ, OrganSchema } from './schemas/organ.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AnatomySystem.name, schema: AnatomySystemSchema },
      { name: Organ.name, schema: OrganSchema },
      { name: Bone.name, schema: BoneSchema },
    ]),
  ],
  controllers: [AnatomyController],
  providers: [AnatomyService],
  exports: [AnatomyService],
})
export class AnatomyModule {}
