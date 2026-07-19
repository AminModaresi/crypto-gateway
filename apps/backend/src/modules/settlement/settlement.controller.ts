import { Controller, Get, Post, Body, Req, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { SettlementService, CreateSettlementDto } from './settlement.service';
import { JwtAuthGuard } from '../../common/guards/jwt.guard';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';

export class CreateSettlementPayloadDto {
  @IsNumber()
  amount: number;

  @IsString()
  destinationAddress: string;

  @IsString()
  network: string;
}

@ApiTags('Settlements')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/settlements')
export class SettlementController {
  constructor(private readonly settlementService: SettlementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get merchant settlement history' })
  @ApiResponse({ status: 200, description: 'Settlement history returned.' })
  async listSettlements(@Req() req: any) {
    const merchantId = req.user.id;
    return this.settlementService.getMerchantSettlements(merchantId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new settlement from unsettled funds' })
  @ApiResponse({ status: 201, description: 'Settlement created successfully.' })
  async createSettlement(@Req() req: any, @Body() dto: CreateSettlementPayloadDto) {
    const merchantId = req.user.id;
    return this.settlementService.createSettlement(merchantId, {
      amount: dto.amount,
      destinationAddress: dto.destinationAddress,
      network: dto.network,
    });
  }
}
