import { Controller, Post, Get, Delete, Body, Param, Req, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { DeveloperService } from './developer.service';
import { JwtAuthGuard } from '../../common/guards/jwt.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class CreateApiKeyDto {
  @IsString()
  @IsNotEmpty()
  name: string;
}

export class ConfigureWebhookDto {
  @IsString()
  @IsNotEmpty()
  url: string;
}

@ApiTags('Developer Tools')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/developer')
export class DeveloperController {
  constructor(private readonly developerService: DeveloperService) {}

  @Post('keys')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Generate a new merchant API Key' })
  @ApiResponse({ status: 201, description: 'API Key successfully generated.' })
  async createKey(@Req() req: any, @Body() dto: CreateApiKeyDto) {
    const merchantId = req.user.id;
    return this.developerService.createApiKey(merchantId, dto.name);
  }

  @Get('keys')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List all active API Keys' })
  async getKeys(@Req() req: any) {
    const merchantId = req.user.id;
    return this.developerService.getApiKeys(merchantId);
  }

  @Delete('keys/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke (delete) a specific API Key' })
  async revokeKey(@Req() req: any, @Param('id') id: string) {
    const merchantId = req.user.id;
    return this.developerService.revokeApiKey(id, merchantId);
  }

  @Post('webhook-config')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Configure or update webhook listener URL' })
  async configureWebhook(@Req() req: any, @Body() dto: ConfigureWebhookDto) {
    const merchantId = req.user.id;
    return this.developerService.configureWebhook(merchantId, dto.url);
  }

  @Get('webhook-config')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retrieve webhook settings' })
  async getWebhookConfig(@Req() req: any) {
    const merchantId = req.user.id;
    return this.developerService.getWebhookConfig(merchantId);
  }

  @Get('webhook-deliveries')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get webhook delivery dispatch logs' })
  async getWebhookDeliveries(@Req() req: any) {
    const merchantId = req.user.id;
    return this.developerService.getWebhookDeliveries(merchantId);
  }
}
