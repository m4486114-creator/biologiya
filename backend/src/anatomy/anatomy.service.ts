import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SEED_BONES_206 } from './data/bones-data.js';
import { SEED_ORGANS, SEED_SYSTEMS } from './data/seed-data.js';
import { CreateOrganDto } from './dto/create-organ.dto.js';
import { QueryOrganDto } from './dto/query-organ.dto.js';
import {
  AnatomySystem,
  AnatomySystemDocument,
} from './schemas/anatomy-system.schema.js';
import { Bone, BoneDocument } from './schemas/bone.schema.js';
import { Organ, OrganDocument } from './schemas/organ.schema.js';

@Injectable()
export class AnatomyService implements OnModuleInit {
  constructor(
    @InjectModel(AnatomySystem.name)
    private readonly systemModel: Model<AnatomySystemDocument>,
    @InjectModel(Organ.name)
    private readonly organModel: Model<OrganDocument>,
    @InjectModel(Bone.name)
    private readonly boneModel: Model<BoneDocument>,
  ) {}

  private seedPromise: Promise<{
    systems: number;
    organs: number;
    bones: number;
  }> | null = null;

  async onModuleInit(): Promise<void> {
    await this.seedIfEmpty();
  }

  async seedIfEmpty(): Promise<{
    systems: number;
    organs: number;
    bones: number;
  }> {
    if (!this.seedPromise) {
      this.seedPromise = this.runSeedCheck().catch((err) => {
        this.seedPromise = null;
        throw err;
      });
    }
    return this.seedPromise;
  }

  private async runSeedCheck(): Promise<{
    systems: number;
    organs: number;
    bones: number;
  }> {
    const [systemCount, organCount, boneCount] = await Promise.all([
      this.systemModel.estimatedDocumentCount(),
      this.organModel.estimatedDocumentCount(),
      this.boneModel.estimatedDocumentCount(),
    ]);

    if (systemCount < SEED_SYSTEMS.length) {
      for (const sys of SEED_SYSTEMS) {
        await this.systemModel.updateOne(
          { slug: sys.slug },
          { $setOnInsert: sys },
          { upsert: true },
        );
      }
    }

    if (organCount === 0) {
      await this.organModel.insertMany(SEED_ORGANS, { ordered: false }).catch(() => undefined);
    }

    if (boneCount < SEED_BONES_206.length) {
      for (const bone of SEED_BONES_206) {
        await this.boneModel.updateOne(
          { slug: bone.slug },
          { $setOnInsert: bone },
          { upsert: true },
        );
      }
    }

    return {
      systems: Math.max(systemCount, SEED_SYSTEMS.length),
      organs: Math.max(organCount, SEED_ORGANS.length),
      bones: Math.max(boneCount, SEED_BONES_206.length),
    };
  }

  async findAllSystems(): Promise<AnatomySystem[]> {
    return this.systemModel
      .find()
      .sort({ layerOrder: 1, nameUz: 1 })
      .lean()
      .exec();
  }

  async findSystemBySlug(slug: string): Promise<AnatomySystem> {
    const system = await this.systemModel.findOne({ slug }).lean().exec();
    if (!system) {
      throw new NotFoundException(`Anatomik tizim topilmadi: ${slug}`);
    }
    return system;
  }

  async findAllOrgans(query: QueryOrganDto): Promise<Organ[]> {
    const filter: Record<string, unknown> = {};
    if (query.system && query.system !== 'all') {
      filter.systemSlug = query.system;
    }
    if (query.search && query.search.trim().length > 0) {
      const regex = new RegExp(query.search.trim(), 'i');
      filter.$or = [
        { nameUz: regex },
        { nameLatin: regex },
        { slug: regex },
        { functionUz: regex },
      ];
    }
    return this.organModel.find(filter).sort({ order: 1, nameUz: 1 }).lean().exec();
  }

  async findOrganBySlug(slug: string): Promise<Organ> {
    const organ = await this.organModel.findOne({ slug }).lean().exec();
    if (!organ) {
      throw new NotFoundException(`Organ topilmadi: ${slug}`);
    }
    return organ;
  }

  async createOrgan(dto: CreateOrganDto): Promise<Organ> {
    const created = new this.organModel(dto);
    return created.save();
  }

  async findAllBones(query?: {
    group?: string;
    search?: string;
  }): Promise<Bone[]> {
    const filter: Record<string, unknown> = {};
    if (query?.group && query.group !== 'all') {
      filter.groupSlug = query.group;
    }
    if (query?.search && query.search.trim().length > 0) {
      const regex = new RegExp(query.search.trim(), 'i');
      filter.$or = [
        { nameUz: regex },
        { nameLatin: regex },
        { groupNameUz: regex },
        { slug: regex },
      ];
    }
    return this.boneModel.find(filter).sort({ order: 1 }).lean().exec();
  }

  async findBoneBySlug(slug: string): Promise<Bone> {
    const bone = await this.boneModel.findOne({ slug }).lean().exec();
    if (!bone) {
      throw new NotFoundException(`Suyak topilmadi: ${slug}`);
    }
    return bone;
  }
}
