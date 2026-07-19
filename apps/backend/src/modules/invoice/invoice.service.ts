import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { WebhookService } from '../webhook/webhook.service';
import { LedgerService } from '../ledger/ledger.service';
import { PricingService } from '../pricing/pricing.service';
import { Decimal } from '@prisma/client/runtime/library';
import {
  CryptoNetwork,
  SUPPORTED_CRYPTOS,
  getCryptoByNetwork,
  isValidNetwork,
} from '../../common/constants/supported-cryptos';

export interface CreateInvoiceDto {
  amount: number;
  currency?: 'USDT';
  expiresInMinutes?: number;
  metadata?: Record<string, any>;
}

@Injectable()
export class InvoiceService {
  private readonly logger = new Logger(InvoiceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly wallet: WalletService,
    private readonly webhook: WebhookService,
    private readonly ledger: LedgerService,
    private readonly pricing: PricingService,
  ) {}

  async getSupportedCryptos() {
    const rates = await Promise.all(
      SUPPORTED_CRYPTOS.map(async (c) => ({
        ...c,
        usdRate: await this.pricing.getUsdRate(c.network),
      })),
    );
    return rates.map(({ network, symbol, name, usdRate, decimals, color }) => ({
      network,
      symbol,
      name,
      usdRate,
      decimals,
      color,
    }));
  }

  /**
   * Creates an invoice. Address is allocated when the customer selects a payment crypto.
   */
  async createInvoice(merchantId: string, dto: CreateInvoiceDto) {
    if (dto.amount <= 0) {
      throw new BadRequestException('Invoice amount must be greater than zero.');
    }

    const expiresIn = dto.expiresInMinutes || 30;
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + expiresIn);

    return this.prisma.$transaction(async (tx) => {
      const invoice = await tx.invoice.create({
        data: {
          merchantId,
          amount: new Decimal(dto.amount),
          currency: dto.currency || 'USDT',
          expiresAt,
          status: 'PENDING',
          metadata: dto.metadata || {},
        },
      });

      await tx.auditLog.create({
        data: {
          merchantId,
          action: 'INVOICE_CREATED',
          metadata: { invoiceId: invoice.id, amount: dto.amount },
        },
      });

      this.logger.log(`Invoice ${invoice.id} created for merchant ${merchantId}`);
      return invoice;
    });
  }

  /**
   * Customer selects which crypto to pay with — allocates a unique deposit address.
   */
  async selectPaymentNetwork(invoiceId: string, network: string) {
    if (!isValidNetwork(network)) {
      throw new BadRequestException(`Unsupported network: ${network}`);
    }

    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { walletAddress: true },
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found.');
    }

    if (invoice.status === 'EXPIRED' || invoice.expiresAt < new Date()) {
      throw new BadRequestException('This invoice has expired.');
    }

    if (['CONFIRMED', 'COMPLETED'].includes(invoice.status)) {
      throw new BadRequestException('This invoice is already paid.');
    }

    // Already selected this network — return existing
    if (invoice.network === network && invoice.walletAddress) {
      return await this.formatPublicInvoice(invoice);
    }

    const cryptoAmount = await this.pricing.convertUsdtToCrypto(Number(invoice.amount), network as CryptoNetwork);

    return this.prisma.$transaction(async (tx) => {
      const allocated = await this.wallet.allocateAddress(network as CryptoNetwork);

      const updated = await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          network: network as CryptoNetwork,
          cryptoAmount: new Decimal(cryptoAmount),
          walletAddressId: allocated.id,
        },
        include: { walletAddress: true },
      });

      await tx.auditLog.create({
        data: {
          merchantId: invoice.merchantId,
          action: 'PAYMENT_NETWORK_SELECTED',
          metadata: {
            invoiceId,
            network,
            address: allocated.address,
            cryptoAmount,
          },
        },
      });

      this.logger.log(`Invoice ${invoiceId} — ${network} address ${allocated.address} allocated`);
      return this.formatPublicInvoice(updated);
    });
  }

  async getInvoice(id: string, merchantId: string) {
    let invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: {
        walletAddress: true,
        transactions: true,
      },
    });

    if (!invoice || invoice.merchantId !== merchantId) {
      throw new NotFoundException('Invoice not found.');
    }

    // On-the-fly expiration: if PENDING/DETECTED and past expiresAt, mark EXPIRED
    if (['PENDING', 'DETECTED'].includes(invoice.status) && invoice.expiresAt < new Date()) {
      invoice = await this.prisma.invoice.update({
        where: { id },
        data: { status: 'EXPIRED' },
        include: { walletAddress: true, transactions: true },
      });
      this.logger.log(`Invoice ${id} expired on-the-fly (merchant fetch)`);
    }

    return invoice;
  }

  async getPublicInvoice(id: string) {
    let invoice = await this.prisma.invoice.findUnique({
      where: { id },
      include: { walletAddress: true },
    });

    if (!invoice) return null;

    // On-the-fly expiration: if PENDING/DETECTED and past expiresAt, mark EXPIRED
    if (['PENDING', 'DETECTED'].includes(invoice.status) && invoice.expiresAt < new Date()) {
      invoice = await this.prisma.invoice.update({
        where: { id },
        data: { status: 'EXPIRED' },
        include: { walletAddress: true },
      });
      this.logger.log(`Invoice ${id} expired on-the-fly (public fetch)`);
    }

    return this.formatPublicInvoice(invoice);
  }

  private async formatPublicInvoice(invoice: any) {
    const network = invoice.network as CryptoNetwork | null;
    const crypto = network ? getCryptoByNetwork(network) : null;

    return {
      id: invoice.id,
      amount: invoice.amount.toString(),
      amountPaid: invoice.amountPaid.toString(),
      cryptoAmount: invoice.cryptoAmount?.toString() ?? null,
      status: invoice.status,
      currency: invoice.currency,
      network: invoice.network,
      cryptoSymbol: crypto?.symbol ?? null,
      cryptoName: crypto?.name ?? null,
      cryptoColor: crypto?.color ?? null,
      expiresAt: invoice.expiresAt,
      createdAt: invoice.createdAt,
      walletAddress: invoice.walletAddress
        ? { address: invoice.walletAddress.address, network: invoice.walletAddress.network }
        : null,
      supportedCryptos: await this.getSupportedCryptos(),
    };
  }

  async simulateInvoiceDepositConfirmation(merchantId: string, invoiceId: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { walletAddress: true },
    });

    if (!invoice || invoice.merchantId !== merchantId) {
      throw new NotFoundException('Invoice not found.');
    }

    if (!invoice.walletAddress) {
      throw new BadRequestException('Customer must select a payment method first.');
    }

    if (!['PENDING', 'DETECTED'].includes(invoice.status)) {
      throw new BadRequestException('Only pending or detected invoices can be simulated for confirmation.');
    }

    if (invoice.expiresAt < new Date()) {
      throw new BadRequestException('Cannot simulate payment for an expired invoice.');
    }

    const depositAmount = invoice.amount;
    const systemTreasury = await this.prisma.ledgerAccount.findFirst({
      where: { merchantId: null, name: 'TREASURY_USDT_ASSET' },
    });

    const unsettledAccount = await this.prisma.ledgerAccount.findUnique({
      where: { merchantId_name: { merchantId, name: 'UNSETTLED_FUNDS' } },
    });

    if (!unsettledAccount) {
      throw new BadRequestException('Merchant unsettled funds account not initialized.');
    }

    return this.prisma.$transaction(async (tx) => {
      const treasuryAccount = systemTreasury
        ? systemTreasury
        : await tx.ledgerAccount.create({
            data: { name: 'TREASURY_USDT_ASSET', type: 'ASSET', currency: 'USDT', balance: new Decimal(0) },
          });

      const blockchainTx = await tx.blockchainTransaction.create({
        data: {
          txHash: `SIMULATED:${invoice.id}`,
          amount: depositAmount,
          fromAddress: 'SIMULATED',
          toAddress: invoice.walletAddress!.address,
          type: 'DEPOSIT',
          status: 'CONFIRMED',
          blockNumber: BigInt(0),
          confirmations: 19,
          invoiceId: invoice.id,
        },
      });

      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: 'CONFIRMED', amountPaid: depositAmount },
      });

      await this.ledger.postTransactionWithClient(tx, {
        referenceType: 'INVOICE_DEPOSIT',
        referenceId: invoice.id,
        blockchainTxId: blockchainTx.id,
        description: `Simulated deposit confirmation for invoice ${invoice.id}`,
        entries: [
          { accountId: treasuryAccount.id, debit: depositAmount, credit: 0 },
          { accountId: unsettledAccount.id, debit: 0, credit: depositAmount },
        ],
      });

      await tx.auditLog.create({
        data: {
          merchantId,
          action: 'INVOICE_PAYMENT_CONFIRMED',
          metadata: { invoiceId: invoice.id, txHash: blockchainTx.txHash, amount: depositAmount.toString() },
        },
      });

      return { invoiceId: invoice.id, status: 'CONFIRMED', txHash: blockchainTx.txHash };
    }, { isolationLevel: 'Serializable' });
  }

  async getMerchantInvoices(merchantId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.invoice.findMany({
        where: { merchantId },
        include: { walletAddress: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.invoice.count({ where: { merchantId } }),
    ]);

    return { items, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async getMerchantStats(merchantId: string) {
    const volumeAgg = await this.prisma.invoice.aggregate({
      where: { merchantId, status: { in: ['CONFIRMED', 'COMPLETED'] } },
      _sum: { amountPaid: true },
    });
    const totalVolume = (volumeAgg._sum.amountPaid ?? 0).toString();

    const activeAddressesCount = await this.prisma.invoice.count({ where: { merchantId } });

    const allInvoices = await this.prisma.invoice.groupBy({
      by: ['status'],
      where: { merchantId },
      _count: { id: true },
    });

    let paidCount = 0;
    let terminalCount = 0;
    for (const group of allInvoices) {
      const { status } = group;
      const count = group._count.id;
      if (status === 'CONFIRMED' || status === 'COMPLETED') {
        paidCount += count;
        terminalCount += count;
      } else if (status === 'EXPIRED' || status === 'FAILED') {
        terminalCount += count;
      }
    }
    const successRateVal = terminalCount > 0 ? (paidCount / terminalCount) * 100 : 100;

    const settledAccount = await this.prisma.ledgerAccount.findUnique({
      where: { merchantId_name: { merchantId, name: 'SETTLED_FUNDS' } },
    });
    const unsettledAccount = await this.prisma.ledgerAccount.findUnique({
      where: { merchantId_name: { merchantId, name: 'UNSETTLED_FUNDS' } },
    });

    return {
      totalVolume,
      activeAddresses: activeAddressesCount.toString(),
      successRate: `${successRateVal.toFixed(1)}%`,
      withdrawable: (settledAccount?.balance ?? 0).toString(),
      unsettledBalance: (unsettledAccount?.balance ?? 0).toString(),
    };
  }

  async getMerchantActivities(merchantId: string) {
    return this.prisma.auditLog.findMany({
      where: { merchantId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
  }

  async sweepExpiredInvoices() {
    this.logger.log('Running background expired invoices sweeper...');
    const now = new Date();

    const expiredInvoices = await this.prisma.invoice.findMany({
      where: { status: 'PENDING', expiresAt: { lt: now } },
    });

    if (expiredInvoices.length > 0) {
      for (const invoice of expiredInvoices) {
        await this.prisma.invoice.update({
          where: { id: invoice.id },
          data: { status: 'EXPIRED' },
        });

        await this.prisma.auditLog.create({
          data: { merchantId: invoice.merchantId, action: 'INVOICE_EXPIRED', metadata: { invoiceId: invoice.id } },
        });

        try {
          await this.webhook.triggerWebhook(invoice.id, 'invoice.expired');
        } catch (err) {
          this.logger.error(`Failed to trigger webhook for expired invoice ${invoice.id}:`, err);
        }
      }
      this.logger.log(`Marked ${expiredInvoices.length} expired invoices as EXPIRED.`);
    }
  }
}
