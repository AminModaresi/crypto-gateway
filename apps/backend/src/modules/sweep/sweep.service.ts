import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { WalletService } from '../wallet/wallet.service';
import { LedgerService } from '../ledger/ledger.service';
import { CryptoNetwork } from '../../common/constants/supported-cryptos';
import { Decimal } from '@prisma/client/runtime/library';

// Chain-specific sweep handlers
import { TronSweepHandler } from './chains/tron.sweep';
import { BscSweepHandler } from './chains/bsc.sweep';
import { BitcoinSweepHandler } from './chains/bitcoin.sweep';
import { SolanaSweepHandler } from './chains/solana.sweep';
import { TonSweepHandler } from './chains/ton.sweep';

export interface SweepResult {
  address: string;
  network: CryptoNetwork;
  txHash: string;
  amount: string;
}

@Injectable()
export class SweepService {
  private readonly logger = new Logger(SweepService.name);

  private readonly handlers: Record<CryptoNetwork, {
    getBalance(address: string): Promise<Decimal>;
    executeSweep(derivationIndex: number, fromAddress: string, amount: Decimal, invoiceId: string): Promise<string>;
  }>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly ledgerService: LedgerService,
  ) {
    this.handlers = {
      [CryptoNetwork.TRON]:   new TronSweepHandler(walletService),
      [CryptoNetwork.BSC]:    new BscSweepHandler(walletService),
      [CryptoNetwork.BITCOIN]:new BitcoinSweepHandler(walletService),
      [CryptoNetwork.SOLANA]: new SolanaSweepHandler(walletService),
      [CryptoNetwork.TON]:    new TonSweepHandler(walletService),
    };
  }

  /**
   * Scans all confirmed invoices across all chains and sweeps balances
   * above the threshold to the respective treasury wallets.
   */
  async sweepPendingBalances(thresholdAmount = 1.0): Promise<SweepResult[]> {
    this.logger.log('Initiating multi-chain auto-sweep...');
    const results: SweepResult[] = [];

    const addresses = await this.prisma.walletAddress.findMany({
      where: {
        isAllocated: true,
        invoice: { status: 'CONFIRMED' },
      },
      include: { invoice: true },
    });

    for (const walletAddress of addresses) {
      const network = walletAddress.network as CryptoNetwork;
      const handler = this.handlers[network];

      if (!handler) {
        this.logger.warn(`No sweep handler for network: ${network}`);
        continue;
      }

      try {
        const balance = await handler.getBalance(walletAddress.address);

        if (balance.lt(new Decimal(thresholdAmount))) {
          this.logger.debug(
            `${network} address ${walletAddress.address}: balance ${balance} below threshold ${thresholdAmount}`,
          );
          continue;
        }

        this.logger.log(
          `Sweeping ${balance.toString()} from ${walletAddress.address} (${network})...`,
        );

        const txHash = await handler.executeSweep(
          walletAddress.derivationIndex,
          walletAddress.address,
          balance,
          walletAddress.invoice!.id,
        );

        await this.recordSweep(
          walletAddress.invoice!.id,
          walletAddress.address,
          network,
          balance,
          txHash,
        );

        results.push({
          address: walletAddress.address,
          network,
          txHash,
          amount: balance.toString(),
        });

        this.logger.log(`Sweep complete: ${network} ${walletAddress.address} → txHash: ${txHash}`);
      } catch (err) {
        this.logger.error(
          `Sweep failed for ${network} address ${walletAddress.address}: ${err.message}`,
        );
      }
    }

    this.logger.log(`Sweep cycle finished. Swept ${results.length} address(es).`);
    return results;
  }

  private async recordSweep(
    invoiceId: string,
    fromAddress: string,
    network: CryptoNetwork,
    amount: Decimal,
    txHash: string,
  ) {
    await this.prisma.$transaction(async (tx) => {
      // Get treasury address for the network
      const treasuryAddress = this.getTreasuryAddress(network);

      await tx.blockchainTransaction.create({
        data: {
          invoiceId,
          txHash,
          amount,
          fromAddress,
          toAddress: treasuryAddress,
          type: 'SWEEP',
          status: 'PENDING',
          blockNumber: BigInt(0),
          confirmations: 0,
        },
      });

      await tx.invoice.update({
        where: { id: invoiceId },
        data: { status: 'COMPLETED' },
      });
    });
  }

  private getTreasuryAddress(network: CryptoNetwork): string {
    const envMap: Record<CryptoNetwork, string> = {
      [CryptoNetwork.TRON]:    process.env.TRON_TREASURY_ADDRESS    || '',
      [CryptoNetwork.BSC]:     process.env.BSC_TREASURY_ADDRESS     || '',
      [CryptoNetwork.BITCOIN]: process.env.BTC_TREASURY_ADDRESS     || '',
      [CryptoNetwork.SOLANA]:  process.env.SOLANA_TREASURY_ADDRESS  || '',
      [CryptoNetwork.TON]:     process.env.TON_TREASURY_ADDRESS     || '',
    };
    return envMap[network] || 'UNKNOWN_TREASURY';
  }
}
