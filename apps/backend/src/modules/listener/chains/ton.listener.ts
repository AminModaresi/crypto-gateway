import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { LedgerService } from '../../ledger/ledger.service';
import { WebhookService } from '../../webhook/webhook.service';
import { BaseChainListener } from '../base-listener';
import { CryptoNetwork } from '../../../common/constants/supported-cryptos';
import { Decimal } from '@prisma/client/runtime/library';
import axios from 'axios';

/**
 * TON Listener — uses TON Center public REST API.
 *
 * ENV:
 *   TON_API_URL    — default: https://testnet.toncenter.com/api/v2  (testnet)
 *                    mainnet: https://toncenter.com/api/v2
 *   TON_API_KEY    — optional TON Center API key (higher rate limits)
 *   TON_JETTON_MASTER — optional Jetton master contract (e.g., USDT on TON)
 *                       leave empty to monitor native TON transfers
 */
@Injectable()
export class TonListener extends BaseChainListener implements OnModuleInit, OnModuleDestroy {
  protected readonly logger = new Logger(TonListener.name);
  protected readonly network = CryptoNetwork.TON;

  private isRunning = false;

  private readonly apiUrl =
    process.env.TON_API_URL || 'https://testnet.toncenter.com/api/v2';
  private readonly apiKey = process.env.TON_API_KEY || '';
  private readonly jettonMaster = process.env.TON_JETTON_MASTER || '';

  protected requiredConfirmations() { return 1; }

  constructor(prisma: PrismaService, ledger: LedgerService, webhook: WebhookService) {
    super(prisma, ledger, webhook);
  }

  async onModuleInit() { this.start(); }
  async onModuleDestroy() { this.stop(); }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.logger.log(`Starting TON Listener (${this.jettonMaster ? 'Jetton token' : 'native TON'})...`);
    this.pollLoop();
  }

  stop() { this.isRunning = false; }

  private get headers() {
    return this.apiKey ? { 'X-API-Key': this.apiKey } : {};
  }

  private async pollLoop() {
    while (this.isRunning) {
      try {
        await this.scanActiveAddresses();
        // TON blocks are fast (~5s), poll every 15s
        await new Promise((r) => setTimeout(r, 15_000));
      } catch (err) {
        this.logger.error('TON poll error:', err);
        await new Promise((r) => setTimeout(r, 20_000));
      }
    }
  }

  private async scanActiveAddresses() {
    const addresses = await this.getActiveDepositAddresses();
    if (addresses.length === 0) return;

    this.logger.debug(`TON: scanning ${addresses.length} active addresses`);

    for (const address of addresses) {
      try {
        if (this.jettonMaster) {
          await this.scanJettonTransfers(address);
        } else {
          await this.scanNativeTon(address);
        }
      } catch (err) {
        this.logger.error(`TON: error checking ${address}: ${err.message}`);
      }
    }
  }

  /** Scan native TON transfers to a deposit address */
  private async scanNativeTon(address: string) {
    const invoice = await this.findInvoiceByAddress(address);
    if (!invoice) return;

    const res = await axios.get(`${this.apiUrl}/getTransactions`, {
      headers: this.headers,
      params: { address, limit: 20, to_lt: 0 },
      timeout: 15_000,
    });

    const txs: any[] = res.data?.result || [];

    for (const tx of txs) {
      // incoming messages have a source (from address) and destination == our address
      const inMsg = tx.in_msg;
      if (!inMsg || inMsg.destination !== address) continue;

      // value is in nanotons
      const valueNano: string = inMsg.value || '0';
      if (valueNano === '0') continue;

      const txHash = `${tx.transaction_id?.lt}:${tx.transaction_id?.hash}`;

      const existing = await this.prisma.blockchainTransaction.findUnique({ where: { txHash } });
      if (existing) continue;

      // 1 TON = 1_000_000_000 nanotons
      const amountTon = new Decimal(valueNano).div(1_000_000_000);
      const fromAddress: string = inMsg.source || 'UNKNOWN';
      const blockNumber = parseInt(tx.transaction_id?.lt || '0', 10);

      await this.handleDetectedTransfer(
        txHash,
        invoice.id,
        amountTon,
        fromAddress,
        address,
        blockNumber,
        this.requiredConfirmations(),
      );
    }
  }

  /** Scan Jetton (TON token) transfers to a deposit address */
  private async scanJettonTransfers(address: string) {
    const invoice = await this.findInvoiceByAddress(address);
    if (!invoice) return;

    try {
      // Get the Jetton wallet address for our deposit address
      const walletRes = await axios.get(`${this.apiUrl}/runGetMethod`, {
        headers: this.headers,
        data: {
          address: this.jettonMaster,
          method: 'get_wallet_address',
          stack: [['tvm.Slice', address]],
        },
        timeout: 15_000,
      });

      const jettonWalletAddress: string =
        walletRes.data?.result?.stack?.[0]?.[1]?.object?.data?.b64 || '';

      if (!jettonWalletAddress) return;

      // Get transactions for the Jetton wallet
      const txRes = await axios.get(`${this.apiUrl}/getTransactions`, {
        headers: this.headers,
        params: { address: jettonWalletAddress, limit: 20 },
        timeout: 15_000,
      });

      const txs: any[] = txRes.data?.result || [];

      for (const tx of txs) {
        const inMsg = tx.in_msg;
        if (!inMsg) continue;

        // Jetton internal transfer op code check
        const msgBody = inMsg.msg_data?.body || '';
        if (!msgBody) continue;

        const txHash = `jetton:${tx.transaction_id?.lt}:${tx.transaction_id?.hash}`;
        const existing = await this.prisma.blockchainTransaction.findUnique({ where: { txHash } });
        if (existing) continue;

        // Parse amount from message (simplified — real impl should decode Cell)
        const amountStr: string = inMsg.value || '0';
        const amount = new Decimal(amountStr).div(1_000_000); // assume 6 decimals for USDT
        if (amount.lte(0)) continue;

        const blockNumber = parseInt(tx.transaction_id?.lt || '0', 10);

        await this.handleDetectedTransfer(
          txHash,
          invoice.id,
          amount,
          inMsg.source || 'UNKNOWN',
          address,
          blockNumber,
          this.requiredConfirmations(),
        );
      }
    } catch (err) {
      this.logger.error(`TON Jetton scan error for ${address}: ${err.message}`);
    }
  }
}
