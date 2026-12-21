import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { SessionGuard } from '../auth/auth.guard.js';
import { AskAiDto } from './ai.dto.js';
import { AiService } from './ai.service.js';

@Controller('api/ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('status')
  getStatus() {
    return {
      configured: this.aiService.isConfigured(),
      model: this.aiService.getModelName(),
    };
  }

  @UseGuards(SessionGuard)
  @Post('ask')
  @HttpCode(200)
  async ask(@Body() dto: AskAiDto) {
    return this.aiService.askBiologyTutor(dto);
  }
}

