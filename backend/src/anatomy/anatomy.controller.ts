import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard, SessionGuard } from '../auth/auth.guard.js';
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

  @UseGuards(SessionGuard)
  @Get('systems')
  findAllSystems() {
    return this.anatomyService.findAllSystems();
  }

  @UseGuards(SessionGuard)
  @Get('systems/:slug')
  findSystemBySlug(@Param('slug') slug: string) {
    return this.anatomyService.findSystemBySlug(slug);
  }

  @UseGuards(SessionGuard)
  @Get('organs')
  findAllOrgans(@Query() query: QueryOrganDto) {
    return this.anatomyService.findAllOrgans(query);
  }

  @UseGuards(SessionGuard)
  @Get('organs/:slug')
  findOrganBySlug(@Param('slug') slug: string) {
    return this.anatomyService.findOrganBySlug(slug);
  }

  @UseGuards(AdminGuard)
  @Post('organs')
  createOrgan(@Body() dto: CreateOrganDto) {
    return this.anatomyService.createOrgan(dto);
  }

  @UseGuards(SessionGuard)
  @Get('bones')
  findAllBones(
    @Query('group') group?: string,
    @Query('search') search?: string,
  ) {
    return this.anatomyService.findAllBones({ group, search });
  }

  @UseGuards(SessionGuard)
  @Get('bones/:slug')
  findBoneBySlug(@Param('slug') slug: string) {
    return this.anatomyService.findBoneBySlug(slug);
  }
}
