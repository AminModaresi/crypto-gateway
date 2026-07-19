import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { LedgerService } from '../../ledger/ledger.service';
import { WebhookService } from '../../webhook/webhook.service';
import { BaseChainListener } from '../base-listener';
import { CryptoNetwork } from '../../../common/constants/supported-cryptos';
import { Decimal } from '@prisma/client/runtime/library';
import axios from 'axios';
import Redis from 'ioredis';

@Injectable()
export class TronListener extends BaseChainListener implements OnModuleInit, OnModuleDestroy {
  protected readonly logger = new Logger(TronListener.name);
  protected readonly network = CryptoNetwork.TRON;

  private redisClient: Redis;
  private isRunning = false;
  private pollTimer: NodeJS.Timeout | null = null;

  private readonly usdtContractAddress =
    process.env.TRON_USDT_CONTRACT_ADDRESS || 'TG3XXyExBkEe49mJu536g75pdnn157F179';
  private readonly tronGridUrl =
    process.env.TRONGRID_API_URL || 'https://api.shasta.trongrid.io';
  private readonly tronGridApiKey = process.env.TRONGRID_API_KEY;

  protected requiredConfirmations() { return 19; }

  constructor(prisma: PrismaService, ledger: LedgerService, webhook: WebhookService) {
    super(prisma, ledger, webhook);
  }

  async onModuleInit() {
    this.redisClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
    this.start();
  }

  async onModuleDestroy() {
    this.stop();
    await this.redisClient.quit();
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.logger.log('Starting TRON USDT (TRC20) Listener...');
    this.pollLoop();
  }

  stop() {
    this.isRunning = false;
    if (this.pollTimer) clearTimeout(this.pollTimer);
  }

  private async pollLoop() {
    while (this.isRunning) {
      try {
        await this.syncBlocks();
        await new Promise((r) => setTimeout(r, 5_000));
      } catch (err) {
        this.logger.error('TRON poll error:', err);
        await new Promise((r) => setTimeout(r, 10_000));
      }
    }
  }

  private async syncBlocks() {
    const currentBlock = await this.getLatestBlockHeight();
    const REDIS_KEY = 'tron_listener:last_scanned_block';
    let lastScanned = await this.redisClient.get(REDIS_KEY);

    if (!lastScanned) {
      lastScanned = (currentBlock - 20).toString();
      await this.redisClient.set(REDIS_KEY, lastScanned);
    }

    const startBlock = parseInt(lastScanned, 10) + 1;
    const endBlock = Math.min(startBlock + 10, currentBlock);
    if (startBlock > endBlock) return;

    this.logger.log(`TRON: scanning blocks ${startBlock} → ${endBlock}`);
    await this.scanTrc20Events(startBlock, endBlock);
    await this.redisClient.set(REDIS_KEY, endBlock.toString());
    await this.updatePendingConfirmations(currentBlock);
  }

  private async scanTrc20Events(startBlock: number, endBlock: number) {
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (this.tronGridApiKey) headers['TRON-PRO-API-KEY'] = this.tronGridApiKey;

      const response = await axios.get(
        `${this.tronGridUrl}/v1/contracts/${this.usdtContractAddress}/events`,
        {
          headers,
          params: {
            event_name: 'Transfer',
            min_block_number: startBlock,
            max_block_number: endBlock,
            only_confirmed: false,
            order_by: 'block_timestamp,asc',
            limit: 100,
          },
        },
      );

      const events: any[] = response.data?.data || [];
      for (const event of events) {
        const blockNumber = parseInt(event.block_number, 10);
        if (blockNumber < startBlock || blockNumber > endBlock) continue;

        const { from, to, value } = event.result;
        if (!to || !value) continue;

        const toAddress = this.hexToTronAddress(to);
        const fromAddress = this.hexToTronAddress(from);

        const invoice = await this.findInvoiceByAddress(toAddress);
        if (!invoice) continue;

        const txAmount = new Decimal(value).div(1_000_000); // USDT 6 decimals
        await this.handleDetectedTransfer(
          event.transaction_id,
          invoice.id,
          txAmount,
          fromAddress,
          toAddress,
          blockNumber,
          0,
        );
      }
    } catch (err) {
      this.logger.error(`TRON scan error: ${err.response?.data ? JSON.stringify(err.response.data) : err.message}`);
    }
  }

  private async updatePendingConfirmations(currentHeight: number) {
    const pending = await this.prisma.blockchainTransaction.findMany({
      where: { status: 'PENDING', type: 'DEPOSIT' },
      include: { invoice: { select: { network: true } } },
    });

    for (const tx of pending) {
      if (tx.invoice?.network !== CryptoNetwork.TRON) continue;
      const confirmations = currentHeight - Number(tx.blockNumber);
      if (confirmations >= this.requiredConfirmations()) {
        await this.promoteToConfirmed(tx.id);
      } else {
        await this.prisma.blockchainTransaction.update({
          where: { id: tx.id },
          data: { confirmations },
        });
      }
    }
  }

  private async getLatestBlockHeight(): Promise<number> {
    try {
      const res = await axios.post(`${this.tronGridUrl}/wallet/getnowblock`);
      return res.data?.block_header?.raw_data?.number || 0;
    } catch {
      return 0;
    }
  }

  private hexToTronAddress(hex: string): string {
    if (hex.startsWith('0x')) hex = hex.slice(2);
    if (hex.length === 40) hex = '41' + hex;
    try {
      const crypto = require('crypto');
      const buf = Buffer.from(hex, 'hex');
      const h1 = crypto.createHash('sha256').update(buf).digest();
      const h2 = crypto.createHash('sha256').update(h1).digest();
      const checksum = h2.slice(0, 4);
      return this.base58Encode(Buffer.concat([buf, checksum]));
    } catch {
      return hex;
    }
  }

  private base58Encode(buffer: Buffer): string {
    const ALPHA = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let x = BigInt('0x' + buffer.toString('hex'));
    let result = '';
    while (x > 0n) {
      result = ALPHA[Number(x % 58n)] + result;
      x /= 58n;
    }
    for (let i = 0; i < buffer.length && buffer[i] === 0; i++) result = '1' + result;
    return result;
  }
}
