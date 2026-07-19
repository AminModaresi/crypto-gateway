import { Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { WebhookService } from '../webhook/webhook.service';
import { Decimal } from '@prisma/client/runtime/library';
import { CryptoNetwork } from '../../common/constants/supported-cryptos';

/**
 * Abstract base for all per-chain blockchain listeners.
 * Each chain extends this and implements `startPolling()`.
 */
export abstract class BaseChainListener {
  protected abstract readonly logger: Logger;
  protected abstract readonly network: CryptoNetwork;

  constructor(
    protected readonly prisma: PrismaService,
    protected readonly ledger: LedgerService,
    protected readonly webhook: WebhookService,
  ) {}

  abstract start(): void;
  abstract stop(): void;

  /**
   * Shared logic: when a deposit is detected on any chain, call this.
   */
  protected async handleDetectedTransfer(
    txHash: string,
    invoiceId: string,
    amount: Decimal,
    fromAddress: string,
    toAddress: string,
    blockNumber: number,
    confirmations: number,
  ) {
    let alreadyExists = false;

    await this.prisma.$transaction(async (tx) => {
      const existingTx = await tx.blockchainTransaction.findUnique({ where: { txHash } });
      if (existingTx) {
        alreadyExists = true;
        return;
      }

      this.logger.log(
        `Detected deposit: ${amount.toString()} on invoice ${invoiceId} (tx: ${txHash})`,
      );

      await tx.blockchainTransaction.create({
        data: {
          txHash,
          invoiceId,
          amount,
          fromAddress,
          toAddress,
          type: 'DEPOSIT',
          status: confirmations >= this.requiredConfirmations() ? 'CONFIRMED' : 'PENDING',
          blockNumber: BigInt(blockNumber),
          confirmations,
        },
      });

      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          status: confirmations >= this.requiredConfirmations() ? 'CONFIRMED' : 'DETECTED',
          amountPaid: { increment: amount },
        },
      });
    });

    if (alreadyExists) return;

    if (confirmations >= this.requiredConfirmations()) {
      await this.postConfirmationLedger(txHash, invoiceId, amount);
      try { await this.webhook.triggerWebhook(invoiceId, 'invoice.confirmed'); } catch { /* ignore */ }
    } else {
      try { await this.webhook.triggerWebhook(invoiceId, 'invoice.detected'); } catch { /* ignore */ }
    }
  }

  /**
   * Called when a previously PENDING transaction reaches enough confirmations.
   */
  protected async promoteToConfirmed(blockchainTxId: string) {
    let invoiceId: string | null = null;
    let amount: Decimal | null = null;

    await this.prisma.$transaction(async (tx) => {
      const bTx = await tx.blockchainTransaction.findUnique({
        where: { id: blockchainTxId },
        include: { invoice: { include: { merchant: true } } },
      });

      if (!bTx || bTx.status === 'CONFIRMED') return;

      await tx.blockchainTransaction.update({
        where: { id: blockchainTxId },
        data: { status: 'CONFIRMED', confirmations: this.requiredConfirmations() },
      });

      const invoice = bTx.invoice;
      if (!invoice) return;

      invoiceId = invoice.id;
      amount = bTx.amount;

      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: 'CONFIRMED' },
      });
    });

    if (invoiceId && amount) {
      await this.postConfirmationLedger(invoiceId, invoiceId, amount);
      try { await this.webhook.triggerWebhook(invoiceId, 'invoice.confirmed'); } catch { /* ignore */ }
    }
  }

  private async postConfirmationLedger(txHashOrId: string, invoiceId: string, amount: Decimal) {
    try {
      const bTx = await this.prisma.blockchainTransaction.findFirst({
        where: { invoiceId, type: 'DEPOSIT' },
        include: { invoice: true },
      });

      if (!bTx) return;

      const systemTreasury = await this.prisma.ledgerAccount.findFirst({
        where: { name: 'TREASURY_USDT_ASSET', type: 'ASSET' },
      });

      const merchantUnsettled = await this.prisma.ledgerAccount.findUnique({
        where: {
          merchantId_name: {
            merchantId: bTx.invoice!.merchantId,
            name: 'UNSETTLED_FUNDS',
          },
        },
      });

      if (!systemTreasury || !merchantUnsettled) {
        this.logger.error(`Ledger accounts not found for invoice ${invoiceId}`);
        return;
      }

      await this.ledger.postTransaction({
        referenceType: 'INVOICE_DEPOSIT',
        referenceId: invoiceId,
        blockchainTxId: bTx.id,
        description: `${this.network} deposit for invoice ${invoiceId}`,
        entries: [
          { accountId: systemTreasury.id, debit: amount, credit: 0 },
          { accountId: merchantUnsettled.id, debit: 0, credit: amount },
        ],
      });
    } catch (err) {
      this.logger.error(`Failed to post ledger for invoice ${invoiceId}: ${err.message}`);
    }
  }

  /** How many confirmations this chain needs before considering a tx final. */
  protected requiredConfirmations(): number {
    return 1;
  }

  /**
   * Finds active invoice by deposit address on this chain.
   */
  protected async findInvoiceByAddress(address: string) {
    const walletAddress = await this.prisma.walletAddress.findFirst({
      where: { address, isAllocated: true, network: this.network },
      include: { invoice: true },
    });
    return walletAddress?.invoice ?? null;
  }

  /**
   * Get all active (PENDING/DETECTED) invoice addresses for this chain.
   */
  protected async getActiveDepositAddresses(): Promise<string[]> {
    const addresses = await this.prisma.walletAddress.findMany({
      where: {
        isAllocated: true,
        network: this.network,
        invoice: { status: { in: ['PENDING', 'DETECTED'] } },
      },
      select: { address: true },
    });
    return addresses.map((a) => a.address);
  }
}
