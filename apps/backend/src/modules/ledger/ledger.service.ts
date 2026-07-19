import { Injectable, Logger, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

export interface LedgerEntryInput {
  accountId: string;
  debit: number | Decimal;
  credit: number | Decimal;
}

export interface PostTransactionInput {
  referenceType: 'INVOICE_DEPOSIT' | 'MERCHANT_WITHDRAWAL' | 'SWEEP_EXPENSE' | 'SYSTEM_FEE';
  referenceId: string;
  blockchainTxId?: string;
  description?: string;
  entries: LedgerEntryInput[];
}

@Injectable()
export class LedgerService {
  private readonly logger = new Logger(LedgerService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Executes and records a double-entry ledger transaction.
   * Ensures idempotence, balancing constraints (sum(debits) === sum(credits)), and atomic updates of account balances.
   */
  async postTransaction(input: PostTransactionInput) {
    return this.prisma.$transaction(async (tx) => {
      return this.executeLedgerTransaction(tx, input);
    }, {
      // Set transactional isolation level to Serializable to ensure absolute race-condition safety
      isolationLevel: 'Serializable',
    });
  }

  async postTransactionWithClient(tx: Prisma.TransactionClient, input: PostTransactionInput) {
    return this.executeLedgerTransaction(tx, input);
  }

  private async executeLedgerTransaction(tx: Prisma.TransactionClient, input: PostTransactionInput) {
    // 1. Idempotency Check
    const existingTx = await tx.ledgerTransaction.findFirst({
      where: {
        referenceType: input.referenceType,
        referenceId: input.referenceId,
      },
    });

    if (existingTx) {
      this.logger.warn(
        `Idempotent match: Ledger transaction for ${input.referenceType} with reference ID ${input.referenceId} already exists. Skipping.`,
      );
      return existingTx;
    }

    // 2. Validate Double-Entry Balancing Act (Sum of Debits === Sum of Credits)
    let totalDebits = new Decimal(0);
    let totalCredits = new Decimal(0);

    for (const entry of input.entries) {
      const debit = new Decimal(entry.debit);
      const credit = new Decimal(entry.credit);

      if (debit.isNegative() || credit.isNegative()) {
        throw new Error('Ledger entry debit/credit values cannot be negative.');
      }

      totalDebits = totalDebits.plus(debit);
      totalCredits = totalCredits.plus(credit);
    }

    if (!totalDebits.equals(totalCredits)) {
      throw new Error(
        `Ledger transaction does not balance. Total Debits: ${totalDebits.toString()}, Total Credits: ${totalCredits.toString()}`,
      );
    }

    if (totalDebits.isZero()) {
      throw new Error('Ledger transaction must have a non-zero debit and credit amount.');
    }

    // 3. Create the Immutable Ledger Transaction Record
    const ledgerTx = await tx.ledgerTransaction.create({
      data: {
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        blockchainTxId: input.blockchainTxId,
        description: input.description,
      },
    });

    // 4. Create Ledger Entries and Atomically Adjust Account Balances
    for (const entry of input.entries) {
      const debit = new Decimal(entry.debit);
      const credit = new Decimal(entry.credit);

      // Record entry
      await tx.ledgerEntry.create({
        data: {
          ledgerTransactionId: ledgerTx.id,
          ledgerAccountId: entry.accountId,
          debit,
          credit,
        },
      });

      // Update ledger account balance:
      // Asset Accounts: + Debit, - Credit
      // Liability/Revenue/Equity: - Debit, + Credit
      const account = await tx.ledgerAccount.findUnique({
        where: { id: entry.accountId },
      });

      if (!account) {
        throw new Error(`Ledger account ${entry.accountId} not found.`);
      }

      let balanceDelta = new Decimal(0);
      if (
        account.type === 'ASSET' ||
        account.type === 'EXPENSE'
      ) {
        balanceDelta = debit.minus(credit);
      } else {
        // LIABILITY, REVENUE
        balanceDelta = credit.minus(debit);
      }

      // Apply balance change in database
      await tx.ledgerAccount.update({
        where: { id: entry.accountId },
        data: {
          balance: {
            increment: balanceDelta,
          },
        },
      });
    }

    this.logger.log(
      `Successfully posted ledger transaction ${ledgerTx.id} reference: [${input.referenceType}] ${input.referenceId}`,
    );

    return ledgerTx;
  }

  /**
   * Helper to ensure basic Ledger Accounts exist for a merchant.
   * Executed during merchant onboarding.
   */
  async initializeMerchantAccounts(merchantId: string): Promise<{ unsettledAccount: string; settledAccount: string }> {
    return this.prisma.$transaction(async (tx) => {
      const unsettled = await tx.ledgerAccount.upsert({
        where: {
          merchantId_name: {
            merchantId,
            name: 'UNSETTLED_FUNDS',
          },
        },
        create: {
          merchantId,
          name: 'UNSETTLED_FUNDS',
          type: 'LIABILITY',
          currency: 'USDT',
        },
        update: {},
      });

      const settled = await tx.ledgerAccount.upsert({
        where: {
          merchantId_name: {
            merchantId,
            name: 'SETTLED_FUNDS',
          },
        },
        create: {
          merchantId,
          name: 'SETTLED_FUNDS',
          type: 'LIABILITY',
          currency: 'USDT',
        },
        update: {},
      });

      return {
        unsettledAccount: unsettled.id,
        settledAccount: settled.id,
      };
    });
  }
}
