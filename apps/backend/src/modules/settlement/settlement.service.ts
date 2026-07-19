import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { LedgerService } from '../ledger/ledger.service';
import { Decimal } from '@prisma/client/runtime/library';
import { CryptoNetwork } from '../../common/constants/supported-cryptos';

// Chain-specific payout handlers (same pattern as sweep)
import { TronPayoutHandler } from './chains/tron.payout';
import { BscPayoutHandler } from './chains/bsc.payout';
import { BitcoinPayoutHandler } from './chains/bitcoin.payout';
import { SolanaPayoutHandler } from './chains/solana.payout';
import { TonPayoutHandler } from './chains/ton.payout';

export interface CreateSettlementDto {
  amount: number;
  destinationAddress: string;
  /** Which network to send payout on. Must match a CryptoNetwork value. */
  network: string;
}

interface PayoutHandler {
  sendPayout(toAddress: string, amount: Decimal): Promise<string>;
}

@Injectable()
export class SettlementService {
  private readonly logger = new Logger(SettlementService.name);

  private readonly handlers: Record<CryptoNetwork, PayoutHandler>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
  ) {
    this.handlers = {
      [CryptoNetwork.TRON]:    new TronPayoutHandler(),
      [CryptoNetwork.BSC]:     new BscPayoutHandler(),
      [CryptoNetwork.BITCOIN]: new BitcoinPayoutHandler(),
      [CryptoNetwork.SOLANA]:  new SolanaPayoutHandler(),
      [CryptoNetwork.TON]:     new TonPayoutHandler(),
    };
  }

  async createSettlement(merchantId: string, dto: CreateSettlementDto) {
    if (dto.amount <= 0) {
      throw new BadRequestException('Settlement amount must be greater than zero.');
    }

    if (!dto.destinationAddress?.trim()) {
      throw new BadRequestException('Destination address is required.');
    }

    const network = dto.network as CryptoNetwork;
    if (!Object.values(CryptoNetwork).includes(network)) {
      throw new BadRequestException(`Unsupported network: ${dto.network}`);
    }

    const handler = this.handlers[network];

    const amount = new Decimal(dto.amount);
    const feePercent = new Decimal(process.env.SETTLEMENT_FEE_PERCENT || '0');
    const fee = amount.mul(feePercent).div(100).toDecimalPlaces(6);
    const netAmount = amount.minus(fee);

    // ── Step 1: ledger debit + create settlement record (PROCESSING) ──
    const settlement = await this.prisma.$transaction(async (tx) => {
      const unsettled = await tx.ledgerAccount.findUnique({
        where: { merchantId_name: { merchantId, name: 'UNSETTLED_FUNDS' } },
      });
      const settled = await tx.ledgerAccount.findUnique({
        where: { merchantId_name: { merchantId, name: 'SETTLED_FUNDS' } },
      });

      if (!unsettled || !settled) {
        throw new NotFoundException('Merchant ledger accounts are not initialized.');
      }

      if (unsettled.balance.lt(amount)) {
        throw new BadRequestException('Insufficient unsettled funds for settlement.');
      }

      const record = await tx.settlement.create({
        data: {
          merchantId,
          amount,
          fee,
          netAmount,
          destinationAddress: dto.destinationAddress,
          status: 'PROCESSING',
        },
      });

      const entries: { accountId: string; debit: number | Decimal; credit: number | Decimal }[] = [
        { accountId: unsettled.id, debit: amount, credit: 0 },
        { accountId: settled.id,   debit: 0,      credit: netAmount },
      ];

      if (!fee.isZero()) {
        const revenueAccount = await tx.ledgerAccount.findFirst({
          where: { name: 'SYSTEM_FEES', type: 'REVENUE' },
        });
        if (!revenueAccount) {
          throw new NotFoundException('System revenue account required for settlement fees.');
        }
        entries.push({ accountId: revenueAccount.id, debit: 0, credit: fee });
      }

      await this.ledger.postTransactionWithClient(tx, {
        referenceType: 'MERCHANT_WITHDRAWAL',
        referenceId: record.id,
        description: `Settlement payout for merchant ${merchantId} on ${network}`,
        entries,
      });

      return record;
    });

    // ── Step 2: broadcast on-chain payout ──
    let txHash: string | null = null;
    let finalStatus: 'COMPLETED' | 'FAILED' = 'COMPLETED';

    try {
      this.logger.log(
        `Broadcasting ${network} payout of ${netAmount} to ${dto.destinationAddress} (settlement ${settlement.id})`,
      );
      txHash = await handler.sendPayout(dto.destinationAddress, netAmount);
      this.logger.log(`Settlement ${settlement.id} on-chain tx: ${txHash}`);
    } catch (err) {
      this.logger.error(`On-chain payout failed for settlement ${settlement.id}: ${err.message}`);
      finalStatus = 'FAILED';
      // Funds remain in SETTLED_FUNDS — admin can retry or refund manually
    }

    // ── Step 3: update settlement record with tx result ──
    const updated = await this.prisma.settlement.update({
      where: { id: settlement.id },
      data: { status: finalStatus, txHash: txHash ?? undefined },
    });

    if (finalStatus === 'COMPLETED') {
      try {
        await this.prisma.$transaction(async (tx) => {
          const systemTreasury = await tx.ledgerAccount.findFirst({
            where: { merchantId: null, name: 'TREASURY_USDT_ASSET', type: 'ASSET' },
          });

          const settled = await tx.ledgerAccount.findUnique({
            where: { merchantId_name: { merchantId, name: 'SETTLED_FUNDS' } },
          });

          if (!systemTreasury || !settled) {
            throw new Error('Required ledger accounts not found for payout logging.');
          }

          await this.ledger.postTransactionWithClient(tx, {
            referenceType: 'MERCHANT_WITHDRAWAL',
            referenceId: `${settlement.id}:payout`,
            description: `On-chain payout sweep for merchant ${merchantId} on ${network}`,
            entries: [
              { accountId: settled.id, debit: netAmount, credit: 0 },
              { accountId: systemTreasury.id, debit: 0, credit: netAmount },
            ],
          });
        }, { isolationLevel: 'Serializable' });
        this.logger.log(`Posted ledger entry for completed payout: ${settlement.id}:payout`);
      } catch (err) {
        this.logger.error(`Failed to post on-chain payout to ledger for settlement ${settlement.id}: ${err.message}`);
      }
    }

    if (finalStatus === 'FAILED') {
      throw new BadRequestException(
        `Settlement ledger entry recorded but on-chain broadcast failed. ` +
        `Settlement ID: ${settlement.id}. Contact support.`,
      );
    }

    return updated;
  }

  async getMerchantSettlements(merchantId: string) {
    return this.prisma.settlement.findMany({
      where: { merchantId },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
  }

  async getMerchantSettlementBalance(merchantId: string) {
    const [unsettled, settled] = await Promise.all([
      this.prisma.ledgerAccount.findUnique({
        where: { merchantId_name: { merchantId, name: 'UNSETTLED_FUNDS' } },
      }),
      this.prisma.ledgerAccount.findUnique({
        where: { merchantId_name: { merchantId, name: 'SETTLED_FUNDS' } },
      }),
    ]);

    return {
      unsettled: unsettled?.balance.toString() ?? '0',
      settled:   settled?.balance.toString()   ?? '0',
    };
  }
}
