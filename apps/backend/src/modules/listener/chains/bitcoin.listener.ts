import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { LedgerService } from '../../ledger/ledger.service';
import { WebhookService } from '../../webhook/webhook.service';
import { BaseChainListener } from '../base-listener';
import { CryptoNetwork } from '../../../common/constants/supported-cryptos';
import { Decimal } from '@prisma/client/runtime/library';
import axios from 'axios';

/**
 * Bitcoin listener — polls Mempool.space (or Blockstream) public REST API.
 * No API key required for testnet/mainnet at reasonable polling rates.
 *
 * ENV:
 *   BTC_API_URL   — default: https://mempool.space/api  (mainnet)
 *                   testnet:  https://mempool.space/testnet/api
 */
@Injectable()
export class BitcoinListener extends BaseChainListener implements OnModuleInit, OnModuleDestroy {
  protected readonly logger = new Logger(BitcoinListener.name);
  protected readonly network = CryptoNetwork.BITCOIN;

  private isRunning = false;

  private readonly apiUrl =
    process.env.BTC_API_URL || 'https://mempool.space/testnet/api';

  /** Bitcoin requires 6 confirmations for finality */
  protected requiredConfirmations() { return 6; }

  constructor(prisma: PrismaService, ledger: LedgerService, webhook: WebhookService) {
    super(prisma, ledger, webhook);
  }

  async onModuleInit() { this.start(); }
  async onModuleDestroy() { this.stop(); }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.logger.log('Starting Bitcoin Listener...');
    this.pollLoop();
  }

  stop() { this.isRunning = false; }

  private async pollLoop() {
    while (this.isRunning) {
      try {
        await this.scanActiveAddresses();
        // Check every 60 seconds — Bitcoin blocks are ~10 minutes
        await new Promise((r) => setTimeout(r, 60_000));
      } catch (err) {
        this.logger.error('Bitcoin poll error:', err);
        await new Promise((r) => setTimeout(r, 30_000));
      }
    }
  }

  /**
   * For each active deposit address, fetch its mempool + confirmed tx history
   * from Mempool.space and handle any new transfers.
   */
  private async scanActiveAddresses() {
    const addresses = await this.getActiveDepositAddresses();
    if (addresses.length === 0) return;

    this.logger.debug(`Bitcoin: scanning ${addresses.length} active addresses`);

    for (const address of addresses) {
      try {
        await this.checkAddress(address);
      } catch (err) {
        this.logger.error(`Bitcoin: error checking address ${address}: ${err.message}`);
      }
    }

    // Also update confirmation counts on pending BTC transactions
    await this.refreshPendingConfirmations();
  }

  private async checkAddress(address: string) {
    // Mempool.space: GET /address/{address}/txs
    const res = await axios.get(`${this.apiUrl}/address/${address}/txs`, {
      timeout: 15_000,
    });

    const txs: any[] = res.data || [];
    const invoice = await this.findInvoiceByAddress(address);
    if (!invoice) return;

    for (const tx of txs) {
      const txHash: string = tx.txid;

      // Check if already recorded
      const existing = await this.prisma.blockchainTransaction.findUnique({ where: { txHash } });
      if (existing) continue;

      // Find the output that pays to our address
      const vout = (tx.vout as any[]).find(
        (out) => out.scriptpubkey_address === address,
      );
      if (!vout) continue;

      // Satoshis → BTC
      const amountBtc = new Decimal(vout.value).div(100_000_000);
      const confirmations: number = tx.status?.confirmed ? (tx.status.block_height ?? 0) : 0;
      const blockNumber: number = tx.status?.block_height ?? 0;

      // Find the first input address as sender
      const fromAddress: string = tx.vin?.[0]?.prevout?.scriptpubkey_address ?? 'UNKNOWN';

      await this.handleDetectedTransfer(
        txHash,
        invoice.id,
        amountBtc,
        fromAddress,
        address,
        blockNumber,
        confirmations,
      );
    }
  }

  private async refreshPendingConfirmations() {
    const pending = await this.prisma.blockchainTransaction.findMany({
      where: { status: 'PENDING', type: 'DEPOSIT' },
      include: { invoice: { select: { network: true } } },
    });

    for (const tx of pending) {
      if (tx.invoice?.network !== CryptoNetwork.BITCOIN) continue;
      try {
        const res = await axios.get(`${this.apiUrl}/tx/${tx.txHash}`, { timeout: 10_000 });
        const data = res.data;
        const confirmations: number = data?.status?.confirmed
          ? (data.status.block_confirmations ?? 1)
          : 0;

        if (confirmations >= this.requiredConfirmations()) {
          await this.promoteToConfirmed(tx.id);
        } else {
          await this.prisma.blockchainTransaction.update({
            where: { id: tx.id },
            data: { confirmations },
          });
        }
      } catch {
        // network error — skip this round
      }
    }
  }
}
