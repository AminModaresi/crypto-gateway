import { Logger } from '@nestjs/common';
import { WalletService } from '../../wallet/wallet.service';
import { Decimal } from '@prisma/client/runtime/library';
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddress,
  createTransferInstruction,
  getAccount,
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token';

/**
 * Solana sweep handler.
 *
 * ENV:
 *   SOLANA_RPC_URL            — default: https://api.devnet.solana.com
 *   SOLANA_TREASURY_ADDRESS   — your Solana treasury wallet address
 *   SOLANA_SPL_TOKEN_ADDRESS  — optional SPL token mint to sweep (e.g., USDC/USDT)
 *                               leave empty to sweep native SOL
 */
export class SolanaSweepHandler {
  private readonly logger = new Logger(SolanaSweepHandler.name);
  private readonly connection: Connection;

  private readonly rpcUrl         = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
  private readonly treasuryAddr   = process.env.SOLANA_TREASURY_ADDRESS || '';
  private readonly splTokenMint   = process.env.SOLANA_SPL_TOKEN_ADDRESS || '';

  constructor(private readonly walletService: WalletService) {
    this.connection = new Connection(this.rpcUrl, 'confirmed');
  }

  async getBalance(address: string): Promise<Decimal> {
    try {
      const pubkey = new PublicKey(address);

      if (this.splTokenMint) {
        const mint = new PublicKey(this.splTokenMint);
        const ata = await getAssociatedTokenAddress(mint, pubkey);
        try {
          const account = await getAccount(this.connection, ata);
          const decimals = await this.getTokenDecimals(mint);
          return new Decimal(account.amount.toString()).div(new Decimal(10).pow(decimals));
        } catch {
          return new Decimal(0); // ATA doesn't exist yet
        }
      } else {
        const lamports = await this.connection.getBalance(pubkey);
        return new Decimal(lamports).div(LAMPORTS_PER_SOL);
      }
    } catch (err) {
      this.logger.error(`Solana balance check failed for ${address}: ${err.message}`);
      return new Decimal(0);
    }
  }

  async executeSweep(
    derivationIndex: number,
    fromAddress: string,
    amount: Decimal,
    _invoiceId: string,
  ): Promise<string> {
    const { privateKey } = this.walletService.deriveSolanaAddress(derivationIndex);
    const keypair = Keypair.fromSeed(Buffer.from(privateKey, 'hex'));

    const fromPubkey = new PublicKey(fromAddress);
    const toPubkey = new PublicKey(this.treasuryAddr);

    if (this.splTokenMint) {
      return this.sweepSplToken(keypair, fromPubkey, toPubkey, amount);
    } else {
      return this.sweepNativeSol(keypair, fromPubkey, toPubkey, amount);
    }
  }

  private async sweepNativeSol(
    keypair: Keypair,
    from: PublicKey,
    to: PublicKey,
    amount: Decimal,
  ): Promise<string> {
    // Reserve minimum rent-exempt lamports (~0.00089 SOL)
    const lamports = amount.mul(LAMPORTS_PER_SOL).toFixed(0);
    const { blockhash } = await this.connection.getLatestBlockhash();

    const tx = new Transaction({ recentBlockhash: blockhash, feePayer: keypair.publicKey });
    tx.add(
      SystemProgram.transfer({
        fromPubkey: from,
        toPubkey: to,
        lamports: BigInt(lamports),
      }),
    );

    const sig = await sendAndConfirmTransaction(this.connection, tx, [keypair]);
    return sig;
  }

  private async sweepSplToken(
    keypair: Keypair,
    from: PublicKey,
    to: PublicKey,
    amount: Decimal,
  ): Promise<string> {
    const mint = new PublicKey(this.splTokenMint);
    const decimals = await this.getTokenDecimals(mint);
    const amountRaw = BigInt(amount.mul(new Decimal(10).pow(decimals)).toFixed(0));

    const fromAta = await getAssociatedTokenAddress(mint, from);
    const toAta   = await getAssociatedTokenAddress(mint, to);

    const { blockhash } = await this.connection.getLatestBlockhash();
    const tx = new Transaction({ recentBlockhash: blockhash, feePayer: keypair.publicKey });

    tx.add(
      createTransferInstruction(fromAta, toAta, from, amountRaw, [], TOKEN_PROGRAM_ID),
    );

    const sig = await sendAndConfirmTransaction(this.connection, tx, [keypair]);
    return sig;
  }

  private async getTokenDecimals(mint: PublicKey): Promise<number> {
    const info = await this.connection.getParsedAccountInfo(mint);
    return (info.value?.data as any)?.parsed?.info?.decimals ?? 6;
  }
}
