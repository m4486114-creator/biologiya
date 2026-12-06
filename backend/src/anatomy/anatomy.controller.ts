import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { AnatomyService } from './anatomy.service.js';
import { CreateOrganDto } from './dto/create-organ.dto.js';
import { QueryOrganDto } from './dto/query-organ.dto.js';

@Controller('api')
export class AnatomyController {
  constructor(private readonly anatomyService: AnatomyService) {}

  @Get('health')
  async getHealth() {
    const counts = await this.anatomyService.seedIfEmpty();
    return {
      status: 'ok',
      service: '3d-human-anatomy-lab-api',
      database: 'mongodb',
      counts,
    };
  }

  @Get('systems')
  findAllSystems() {
    return this.anatomyService.findAllSystems();
  }

  @Get('systems/:slug')
  findSystemBySlug(@Param('slug') slug: string) {
    return this.anatomyService.findSystemBySlug(slug);
  }

  @Get('organs')
  findAllOrgans(@Query() query: QueryOrganDto) {
    return this.anatomyService.findAllOrgans(query);
  }

  @Get('organs/:slug')
  findOrganBySlug(@Param('slug') slug: string) {
    return this.anatomyService.findOrganBySlug(slug);
  }

  @Post('organs')
  createOrgan(@Body() dto: CreateOrganDto) {
    return this.anatomyService.createOrgan(dto);
  }

  @Get('bones')
  findAllBones(
    @Query('group') group?: string,
    @Query('search') search?: string,
  ) {
    return this.anatomyService.findAllBones({ group, search });
  }

  @Get('bones/:slug')
  findBoneBySlug(@Param('slug') slug: string) {
    return this.anatomyService.findBoneBySlug(slug);
  }
}
