import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { LedgerService } from '../../ledger/ledger.service';
import { WebhookService } from '../../webhook/webhook.service';
import { BaseChainListener } from '../base-listener';
import { CryptoNetwork } from '../../../common/constants/supported-cryptos';
import { Decimal } from '@prisma/client/runtime/library';
import {
  Connection,
  PublicKey,
  LAMPORTS_PER_SOL,
  ParsedTransactionWithMeta,
} from '@solana/web3.js';

/**
 * Solana Listener — uses @solana/web3.js to poll confirmed transactions.
 *
 * ENV:
 *   SOLANA_RPC_URL             — default: https://api.devnet.solana.com
 *   SOLANA_SPL_TOKEN_ADDRESS   — optional SPL token mint (e.g., USDC/USDT on Solana)
 *                                leave empty to monitor native SOL transfers
 */
@Injectable()
export class SolanaListener extends BaseChainListener implements OnModuleInit, OnModuleDestroy {
  protected readonly logger = new Logger(SolanaListener.name);
  protected readonly network = CryptoNetwork.SOLANA;

  private isRunning = false;
  private connection: Connection;

  private readonly rpcUrl =
    process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';

  // If set, monitors SPL token transfers to deposit addresses
  private readonly splTokenMint = process.env.SOLANA_SPL_TOKEN_ADDRESS || '';

  /** Solana has very fast finality — 1 confirmation is enough for most cases */
  protected requiredConfirmations() { return 1; }

  constructor(prisma: PrismaService, ledger: LedgerService, webhook: WebhookService) {
    super(prisma, ledger, webhook);
  }

  async onModuleInit() {
    this.connection = new Connection(this.rpcUrl, 'confirmed');
    this.start();
  }

  async onModuleDestroy() { this.stop(); }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.logger.log(`Starting Solana Listener (${this.splTokenMint ? 'SPL token' : 'native SOL'})...`);
    this.pollLoop();
  }

  stop() { this.isRunning = false; }

  private async pollLoop() {
    while (this.isRunning) {
      try {
        await this.scanActiveAddresses();
        // Poll every 10 seconds — Solana slots are ~400ms
        await new Promise((r) => setTimeout(r, 10_000));
      } catch (err) {
        this.logger.error('Solana poll error:', err);
        await new Promise((r) => setTimeout(r, 15_000));
      }
    }
  }

  private async scanActiveAddresses() {
    const addresses = await this.getActiveDepositAddresses();
    if (addresses.length === 0) return;

    this.logger.debug(`Solana: scanning ${addresses.length} active addresses`);

    for (const address of addresses) {
      try {
        await this.checkAddress(address);
      } catch (err) {
        this.logger.error(`Solana: error checking ${address}: ${err.message}`);
      }
    }
  }

  private async checkAddress(address: string) {
    const pubkey = new PublicKey(address);
    const invoice = await this.findInvoiceByAddress(address);
    if (!invoice) return;

    // Fetch last 10 confirmed signatures for this address
    const signatures = await this.connection.getSignaturesForAddress(pubkey, { limit: 10 });

    for (const sigInfo of signatures) {
      const txHash = sigInfo.signature;

      const existing = await this.prisma.blockchainTransaction.findUnique({ where: { txHash } });
      if (existing) continue;

      const tx = await this.connection.getParsedTransaction(txHash, {
        maxSupportedTransactionVersion: 0,
      });
      if (!tx) continue;

      const amount = this.splTokenMint
        ? this.extractSplAmount(tx, address, this.splTokenMint)
        : this.extractSolAmount(tx, address);

      if (!amount || amount.lte(0)) continue;

      const blockNumber = tx.slot;
      const fromAddress = this.extractSender(tx, address);

      await this.handleDetectedTransfer(
        txHash,
        invoice.id,
        amount,
        fromAddress,
        address,
        blockNumber,
        // Solana transactions in getSignaturesForAddress are already confirmed
        this.requiredConfirmations(),
      );
    }
  }

  /** Extract native SOL received by the target address */
  private extractSolAmount(tx: ParsedTransactionWithMeta, toAddress: string): Decimal | null {
    const accountKeys = tx.transaction.message.accountKeys;
    const toIndex = accountKeys.findIndex((k) => k.pubkey.toBase58() === toAddress);
    if (toIndex === -1) return null;

    const preBal = tx.meta?.preBalances?.[toIndex] ?? 0;
    const postBal = tx.meta?.postBalances?.[toIndex] ?? 0;
    const diff = postBal - preBal;
    if (diff <= 0) return null;

    return new Decimal(diff).div(LAMPORTS_PER_SOL);
  }

  /** Extract SPL token amount received by the target address */
  private extractSplAmount(
    tx: ParsedTransactionWithMeta,
    toAddress: string,
    tokenMint: string,
  ): Decimal | null {
    const tokenBalances = tx.meta?.postTokenBalances;
    if (!tokenBalances) return null;

    const preBalances = tx.meta?.preTokenBalances ?? [];

    for (const postBal of tokenBalances) {
      if (postBal.mint !== tokenMint) continue;
      if (postBal.owner !== toAddress) continue;

      const preBal = preBalances.find(
        (p) => p.accountIndex === postBal.accountIndex,
      );

      const postAmount = new Decimal(postBal.uiTokenAmount.uiAmountString ?? '0');
      const preAmount = new Decimal(preBal?.uiTokenAmount.uiAmountString ?? '0');
      const diff = postAmount.minus(preAmount);

      if (diff.gt(0)) return diff;
    }
    return null;
  }

  private extractSender(tx: ParsedTransactionWithMeta, toAddress: string): string {
    const keys = tx.transaction.message.accountKeys;
    const sender = keys.find((k) => k.pubkey.toBase58() !== toAddress && k.signer);
    return sender?.pubkey.toBase58() ?? 'UNKNOWN';
  }
}
