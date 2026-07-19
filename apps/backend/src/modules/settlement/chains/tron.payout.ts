import { Logger } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
const TronWeb = require('tronweb');

/**
 * Sends USDT (TRC20) from the treasury hot wallet to the merchant's address.
 *
 * ENV:
 *   TRON_FULL_NODE_URL           — TronGrid RPC
 *   TRONGRID_API_KEY             — optional
 *   TRON_USDT_CONTRACT_ADDRESS   — TRC20 USDT contract
 *   TRON_TREASURY_PRIVATE_KEY    — hot wallet private key that holds swept funds
 */
export class TronPayoutHandler {
  private readonly logger = new Logger(TronPayoutHandler.name);
  private readonly tronWeb: any;

  private readonly usdtContract    = process.env.TRON_USDT_CONTRACT_ADDRESS || '';
  private readonly treasuryPrivKey = process.env.TRON_TREASURY_PRIVATE_KEY  || '';

  constructor() {
    this.tronWeb = new TronWeb({
      fullHost: process.env.TRON_FULL_NODE_URL || 'https://api.shasta.trongrid.io',
      headers: process.env.TRONGRID_API_KEY
        ? { 'TRON-PRO-API-KEY': process.env.TRONGRID_API_KEY }
        : {},
      privateKey: this.treasuryPrivKey,
    });
  }

  async sendPayout(toAddress: string, amount: Decimal): Promise<string> {
    if (!this.treasuryPrivKey) throw new Error('TRON_TREASURY_PRIVATE_KEY not set');
    if (!this.usdtContract)    throw new Error('TRON_USDT_CONTRACT_ADDRESS not set');

    const amountInSun = amount.mul(1_000_000).toFixed(0);
    const contract = await this.tronWeb.contract().at(this.usdtContract);
    const txHash = await contract
      .transfer(toAddress, amountInSun)
      .send({ feeLimit: 15_000_000, callValue: 0 });

    this.logger.log(`TRON payout sent: ${txHash}`);
    return txHash;
  }
}
