import { Controller, Post, Get, Body, Param, Query, UseGuards, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { InvoiceService, CreateInvoiceDto } from './invoice.service';
import { JwtAuthGuard } from '../../common/guards/jwt.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { IsNumber, IsString, IsOptional, IsObject } from 'class-validator';

export class CreateInvoicePayloadDto {
  @IsNumber()
  amount: number;

  @IsString()
  currency: 'USDT';

  @IsOptional()
  @IsNumber()
  expiresInMinutes?: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

@ApiTags('Invoices')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/invoices')
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new multi-crypto invoice' })
  @ApiResponse({ status: 201, description: 'Invoice successfully created.' })
  async createInvoice(@Req() req: any, @Body() dto: CreateInvoicePayloadDto) {
    const merchantId = req.user.id;
    return this.invoiceService.createInvoice(merchantId, {
      amount: dto.amount,
      currency: dto.currency,
      expiresInMinutes: dto.expiresInMinutes,
      metadata: dto.metadata,
    });
  }

  @Get('stats')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get merchant dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Merchant stats returned.' })
  async getStats(@Req() req: any) {
    const merchantId = req.user.id;
    return this.invoiceService.getMerchantStats(merchantId);
  }

  @Get('activities')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get merchant recent audit activity logs' })
  @ApiResponse({ status: 200, description: 'Merchant activities returned.' })
  async getActivities(@Req() req: any) {
    const merchantId = req.user.id;
    return this.invoiceService.getMerchantActivities(merchantId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get details of an invoice' })
  @ApiResponse({ status: 200, description: 'Invoice details returned.' })
  @ApiResponse({ status: 404, description: 'Invoice not found.' })
  async getInvoice(@Req() req: any, @Param('id') id: string) {
    const merchantId = req.user.id;
    return this.invoiceService.getInvoice(id, merchantId);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List paginated invoices' })
  @ApiResponse({ status: 200, description: 'List of invoices returned.' })
  async listInvoices(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    const merchantId = req.user.id;
    return this.invoiceService.getMerchantInvoices(merchantId, Number(page || 1), Number(limit || 10));
  }
}
