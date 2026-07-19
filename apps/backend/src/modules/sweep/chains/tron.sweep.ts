import { Logger } from '@nestjs/common';
import { WalletService } from '../../wallet/wallet.service';
import { Decimal } from '@prisma/client/runtime/library';
const TronWeb = require('tronweb');

export class TronSweepHandler {
  private readonly logger = new Logger(TronSweepHandler.name);
  private tronWeb: any;

  private readonly usdtContract  = process.env.TRON_USDT_CONTRACT_ADDRESS || '';
  private readonly treasuryAddress = process.env.TRON_TREASURY_ADDRESS
    || process.env.TRON_TREASURY_WALLET_ADDRESS || '';

  constructor(private readonly walletService: WalletService) {
    this.tronWeb = new TronWeb({
      fullHost: process.env.TRON_FULL_NODE_URL || 'https://api.shasta.trongrid.io',
      headers: process.env.TRONGRID_API_KEY
        ? { 'TRON-PRO-API-KEY': process.env.TRONGRID_API_KEY }
        : {},
    });
  }

  async getBalance(address: string): Promise<Decimal> {
    try {
      const contract = await this.tronWeb.contract().at(this.usdtContract);
      const raw = (await contract.balanceOf(address).call()).toString();
      return new Decimal(raw).div(1_000_000); // USDT 6 decimals
    } catch (err) {
      this.logger.error(`TRON balance check failed for ${address}: ${err.message}`);
      return new Decimal(0);
    }
  }

  async executeSweep(
    derivationIndex: number,
    fromAddress: string,
    amount: Decimal,
    _invoiceId: string,
  ): Promise<string> {
    const { privateKey } = this.walletService.deriveTronAddress(derivationIndex);
    const amountInSun = amount.mul(1_000_000).toFixed(0);

    this.tronWeb.setPrivateKey(privateKey);
    const contract = await this.tronWeb.contract().at(this.usdtContract);

    const txHash = await contract
      .transfer(this.treasuryAddress, amountInSun)
      .send({ feeLimit: 15_000_000, callValue: 0 });

    return txHash;
  }
}
