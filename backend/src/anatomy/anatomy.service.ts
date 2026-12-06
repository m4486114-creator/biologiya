import { Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateOrganDto } from './dto/create-organ.dto.js';
import { QueryOrganDto } from './dto/query-organ.dto.js';
import { SEED_ORGANS, SEED_SYSTEMS } from './data/seed-data.js';
import {
  AnatomySystem,
  AnatomySystemDocument,
} from './schemas/anatomy-system.schema.js';
import { Organ, OrganDocument } from './schemas/organ.schema.js';

@Injectable()
export class AnatomyService implements OnModuleInit {
  constructor(
    @InjectModel(AnatomySystem.name)
    private readonly systemModel: Model<AnatomySystemDocument>,
    @InjectModel(Organ.name)
    private readonly organModel: Model<OrganDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedIfEmpty();
  }

  async seedIfEmpty(): Promise<{ systems: number; organs: number }> {
    const systemCount = await this.systemModel.countDocuments();
    if (systemCount === 0) {
      await this.systemModel.insertMany(SEED_SYSTEMS);
    }

    const organCount = await this.organModel.countDocuments();
    if (organCount === 0) {
      await this.organModel.insertMany(SEED_ORGANS);
    }

    return {
      systems: await this.systemModel.countDocuments(),
      organs: await this.organModel.countDocuments(),
    };
  }

  async findAllSystems(): Promise<AnatomySystem[]> {
    return this.systemModel.find().sort({ layerOrder: 1, nameUz: 1 }).lean().exec();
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
}

