import { Logger } from '@nestjs/common';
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
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token';

/**
 * Sends SOL or SPL tokens from the treasury hot wallet to the merchant.
 *
 * ENV:
 *   SOLANA_RPC_URL                — default: https://api.devnet.solana.com
 *   SOLANA_SPL_TOKEN_ADDRESS      — optional SPL token mint (leave empty for native SOL)
 *   SOLANA_TREASURY_PRIVATE_KEY   — treasury keypair seed as hex
 */
export class SolanaPayoutHandler {
  private readonly logger = new Logger(SolanaPayoutHandler.name);
  private readonly connection: Connection;

  private readonly rpcUrl          = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
  private readonly splTokenMint    = process.env.SOLANA_SPL_TOKEN_ADDRESS || '';
  private readonly treasuryPrivKey = process.env.SOLANA_TREASURY_PRIVATE_KEY || '';

  constructor() {
    this.connection = new Connection(this.rpcUrl, 'confirmed');
  }

  async sendPayout(toAddress: string, amount: Decimal): Promise<string> {
    if (!this.treasuryPrivKey) throw new Error('SOLANA_TREASURY_PRIVATE_KEY not set');

    let keypair: Keypair;
    const keyBuffer = Buffer.from(this.treasuryPrivKey.trim(), 'hex');
    if (keyBuffer.length === 64) {
      keypair = Keypair.fromSecretKey(new Uint8Array(keyBuffer));
    } else if (keyBuffer.length === 32) {
      keypair = Keypair.fromSeed(keyBuffer);
    } else {
      throw new Error('Invalid Solana private key length. Must be 32 bytes (seed) or 64 bytes (secret key).');
    }
    const toPubkey = new PublicKey(toAddress);

    if (this.splTokenMint) {
      return this.sendSplToken(keypair, toPubkey, amount);
    } else {
      return this.sendNativeSol(keypair, toPubkey, amount);
    }
  }

  private async sendNativeSol(
    keypair: Keypair,
    to: PublicKey,
    amount: Decimal,
  ): Promise<string> {
    const lamports = BigInt(amount.mul(LAMPORTS_PER_SOL).toFixed(0));
    const { blockhash } = await this.connection.getLatestBlockhash();

    const tx = new Transaction({ recentBlockhash: blockhash, feePayer: keypair.publicKey });
    tx.add(
      SystemProgram.transfer({
        fromPubkey: keypair.publicKey,
        toPubkey: to,
        lamports,
      }),
    );

    const sig = await sendAndConfirmTransaction(this.connection, tx, [keypair]);
    this.logger.log(`Solana native payout sent: ${sig}`);
    return sig;
  }

  private async sendSplToken(
    keypair: Keypair,
    to: PublicKey,
    amount: Decimal,
  ): Promise<string> {
    const mint = new PublicKey(this.splTokenMint);
    const decimals = await this.getTokenDecimals(mint);
    const amountRaw = BigInt(amount.mul(new Decimal(10).pow(decimals)).toFixed(0));

    const fromAta = await getAssociatedTokenAddress(mint, keypair.publicKey);
    const toAta   = await getAssociatedTokenAddress(mint, to);

    const { blockhash } = await this.connection.getLatestBlockhash();
    const tx = new Transaction({ recentBlockhash: blockhash, feePayer: keypair.publicKey });
    tx.add(
      createTransferInstruction(fromAta, toAta, keypair.publicKey, amountRaw, [], TOKEN_PROGRAM_ID),
    );

    const sig = await sendAndConfirmTransaction(this.connection, tx, [keypair]);
    this.logger.log(`Solana SPL token payout sent: ${sig}`);
    return sig;
  }

  private async getTokenDecimals(mint: PublicKey): Promise<number> {
    const info = await this.connection.getParsedAccountInfo(mint);
    return (info.value?.data as any)?.parsed?.info?.decimals ?? 6;
  }
}
