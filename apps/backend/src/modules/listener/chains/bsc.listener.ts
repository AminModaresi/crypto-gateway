import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { LedgerService } from '../../ledger/ledger.service';
import { WebhookService } from '../../webhook/webhook.service';
import { BaseChainListener } from '../base-listener';
import { CryptoNetwork } from '../../../common/constants/supported-cryptos';
import { Decimal } from '@prisma/client/runtime/library';
import { ethers } from 'ethers';

/**
 * BSC Listener — uses ethers.js JsonRpcProvider to poll BNB Smart Chain.
 *
 * ENV:
 *   BSC_RPC_URL          — default: https://bsc-testnet-rpc.publicnode.com
 *   BSC_TREASURY_ADDRESS — your treasury wallet on BSC
 *
 * Monitors BNB native transfers.
 * For BEP20 tokens (e.g. BSC-USDT), set BSC_TOKEN_CONTRACT_ADDRESS.
 */
@Injectable()
export class BscListener extends BaseChainListener implements OnModuleInit, OnModuleDestroy {
  protected readonly logger = new Logger(BscListener.name);
  protected readonly network = CryptoNetwork.BSC;

  private isRunning = false;
  private provider: ethers.JsonRpcProvider;

  private readonly rpcUrl =
    process.env.BSC_RPC_URL || 'https://bsc-testnet-rpc.publicnode.com';

  // Optional BEP20 token contract (e.g., BSC-USDT). Leave empty to monitor native BNB.
  private readonly tokenContract = process.env.BSC_TOKEN_CONTRACT_ADDRESS || '';

  private readonly ERC20_TRANSFER_TOPIC =
    '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';

  private readonly ERC20_ABI = [
    'event Transfer(address indexed from, address indexed to, uint256 value)',
    'function decimals() view returns (uint8)',
  ];

  protected requiredConfirmations() { return 15; }

  constructor(prisma: PrismaService, ledger: LedgerService, webhook: WebhookService) {
    super(prisma, ledger, webhook);
  }

  async onModuleInit() {
    this.provider = new ethers.JsonRpcProvider(this.rpcUrl);
    this.start();
  }

  async onModuleDestroy() {
    this.stop();
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.logger.log(`Starting BSC Listener (${this.tokenContract ? 'BEP20 token' : 'native BNB'})...`);
    this.pollLoop();
  }

  stop() { this.isRunning = false; }

  private async pollLoop() {
    while (this.isRunning) {
      try {
        await this.scanActiveAddresses();
        await new Promise((r) => setTimeout(r, 15_000));
      } catch (err) {
        this.logger.error('BSC poll error:', err);
        await new Promise((r) => setTimeout(r, 20_000));
      }
    }
  }

  private async scanActiveAddresses() {
    const addresses = await this.getActiveDepositAddresses();
    if (addresses.length === 0) return;

    this.logger.debug(`BSC: scanning ${addresses.length} active addresses`);

    const currentBlock = await this.provider.getBlockNumber();

    for (const address of addresses) {
      try {
        if (this.tokenContract) {
          await this.scanBep20Transfers(address, currentBlock);
        } else {
          await this.scanNativeBnb(address, currentBlock);
        }
      } catch (err) {
        this.logger.error(`BSC: error scanning address ${address}: ${err.message}`);
      }
    }

    await this.refreshPendingConfirmations(currentBlock);
  }

  /** Scans BEP20 token Transfer events to the given address */
  private async scanBep20Transfers(address: string, currentBlock: number) {
    const invoice = await this.findInvoiceByAddress(address);
    if (!invoice) return;

    const contract = new ethers.Contract(this.tokenContract, this.ERC20_ABI, this.provider);
    const decimals = await contract.decimals();

    // Look back ~100 blocks (~5 min)
    const fromBlock = Math.max(0, currentBlock - 100);
    const filter = contract.filters.Transfer(null, address);
    const events = await contract.queryFilter(filter, fromBlock, currentBlock);

    for (const event of events) {
      const log = event as ethers.EventLog;
      const txHash = log.transactionHash;

      const existing = await this.prisma.blockchainTransaction.findUnique({ where: { txHash } });
      if (existing) continue;

      const amount = new Decimal(log.args[2].toString()).div(
        new Decimal(10).pow(Number(decimals)),
      );
      const fromAddress: string = log.args[0];
      const blockNumber = log.blockNumber;
      const confirmations = currentBlock - blockNumber;

      await this.handleDetectedTransfer(
        txHash,
        invoice.id,
        amount,
        fromAddress,
        address,
        blockNumber,
        confirmations,
      );
    }
  }

  /** Scans native BNB transfers (checks balance delta approach) */
  private async scanNativeBnb(address: string, currentBlock: number) {
    const invoice = await this.findInvoiceByAddress(address);
    if (!invoice) return;

    // Use getLogs with no filter — check native ETH-like transfers via value in block txs
    // For BSC native, we fetch address transaction history via block scan in the last 50 blocks
    const fromBlock = Math.max(0, currentBlock - 50);

    for (let blockNum = fromBlock; blockNum <= currentBlock; blockNum++) {
      try {
        const block = await this.provider.getBlock(blockNum, true);
        if (!block || !block.prefetchedTransactions) continue;

        for (const tx of block.prefetchedTransactions) {
          if (tx.to?.toLowerCase() !== address.toLowerCase()) continue;
          if (tx.value === 0n) continue;

          const txHash = tx.hash;
          const existing = await this.prisma.blockchainTransaction.findUnique({ where: { txHash } });
          if (existing) continue;

          const amountBnb = new Decimal(ethers.formatEther(tx.value));
          const confirmations = currentBlock - blockNum;
          const fromAddr = tx.from;

          await this.handleDetectedTransfer(
            txHash,
            invoice.id,
            amountBnb,
            fromAddr,
            address,
            blockNum,
            confirmations,
          );
        }
      } catch {
        // skip individual block errors
      }
    }
  }

  private async refreshPendingConfirmations(currentBlock: number) {
    const pending = await this.prisma.blockchainTransaction.findMany({
      where: { status: 'PENDING', type: 'DEPOSIT' },
      include: { invoice: { select: { network: true } } },
    });

    for (const tx of pending) {
      if (tx.invoice?.network !== CryptoNetwork.BSC) continue;
      const confirmations = currentBlock - Number(tx.blockNumber);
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
}
