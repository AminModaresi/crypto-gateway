import { Controller, Post, Get, Body, Param, Req, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { InvoiceService } from '../invoice/invoice.service';
import { ApiKeyAuthGuard } from '../../common/guards/api-key.guard';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { IsNumber, IsString, IsOptional, IsObject } from 'class-validator';

export class DevCreateInvoiceDto {
  @IsNumber()
  amount: number;

  @IsOptional()
  @IsString()
  currency?: 'USDT';

  @IsOptional()
  @IsNumber()
  expiresInMinutes?: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

@ApiTags('Developer API (v1)')
@ApiHeader({
  name: 'x-api-key',
  description: 'Cryptographically hashed merchant API credential',
  required: true,
})
@UseGuards(ApiKeyAuthGuard)
@Controller('api/v1/invoices')
export class DeveloperApiController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Programmatically generate a multi-crypto payment invoice' })
  @ApiResponse({ status: 201, description: 'Invoice successfully created.' })
  @ApiResponse({ status: 401, description: 'Missing or invalid x-api-key.' })
  async createInvoice(@Req() req: any, @Body() dto: DevCreateInvoiceDto) {
    const merchantId = req.user.id;
    return this.invoiceService.createInvoice(merchantId, {
      amount: dto.amount,
      currency: dto.currency || 'USDT',
      expiresInMinutes: dto.expiresInMinutes,
      metadata: {
        ...dto.metadata,
        integration: 'api_v1',
      },
    });
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fetch details & status of an invoice' })
  @ApiResponse({ status: 200, description: 'Invoice details returned successfully.' })
  @ApiResponse({ status: 404, description: 'Invoice not found.' })
  async getInvoice(@Req() req: any, @Param('id') id: string) {
    const merchantId = req.user.id;
    return this.invoiceService.getInvoice(id, merchantId);
  }

  @Post(':id/simulate-confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Simulate a confirmed invoice deposit for accounting testing' })
  @ApiResponse({ status: 200, description: 'Invoice simulated as confirmed and ledger posted.' })
  @ApiResponse({ status: 400, description: 'Invoice cannot be simulated in current status.' })
  async simulateConfirm(@Req() req: any, @Param('id') id: string) {
    const merchantId = req.user.id;
    return this.invoiceService.simulateInvoiceDepositConfirmation(merchantId, id);
  }
}
