import { Controller, Get, Post, Param, Body, HttpCode, HttpStatus, NotFoundException } from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { IsString } from 'class-validator';

class SelectCryptoDto {
  @IsString()
  network: string;
}

@ApiTags('Invoices')
@Controller('api/invoices/public')
export class InvoicePublicController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Get('supported-coins')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'List all supported cryptocurrencies' })
  getSupportedCoins() {
    return this.invoiceService.getSupportedCryptos();
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Fetch public invoice payment details' })
  @ApiResponse({ status: 200, description: 'Invoice payment details returned.' })
  @ApiResponse({ status: 404, description: 'Invoice not found.' })
  async getPublicInvoice(@Param('id') id: string) {
    const invoice = await this.invoiceService.getPublicInvoice(id);
    if (!invoice) throw new NotFoundException('Invoice not found.');
    return invoice;
  }

  @Post(':id/select-crypto')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Select payment cryptocurrency and allocate deposit address' })
  @ApiResponse({ status: 200, description: 'Payment address allocated.' })
  async selectCrypto(@Param('id') id: string, @Body() dto: SelectCryptoDto) {
    return this.invoiceService.selectPaymentNetwork(id, dto.network);
  }
}
