import { Logger } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import { ethers } from 'ethers';

const ERC20_ABI = [
  'function transfer(address to, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
];

/**
 * Sends BEP-20 tokens (or native BNB) from the treasury hot wallet to the merchant.
 *
 * ENV:
 *   BSC_RPC_URL                  — BNB Smart Chain RPC endpoint
 *   BSC_TOKEN_CONTRACT_ADDRESS   — BEP-20 token contract (leave empty for native BNB)
 *   BSC_TREASURY_PRIVATE_KEY     — treasury hot wallet private key
 */
export class BscPayoutHandler {
  private readonly logger = new Logger(BscPayoutHandler.name);
  private readonly provider: ethers.JsonRpcProvider;

  private readonly rpcUrl          = process.env.BSC_RPC_URL || 'https://bsc-testnet-rpc.publicnode.com';
  private readonly tokenContract   = process.env.BSC_TOKEN_CONTRACT_ADDRESS || '';
  private readonly treasuryPrivKey = process.env.BSC_TREASURY_PRIVATE_KEY || '';

  constructor() {
    this.provider = new ethers.JsonRpcProvider(this.rpcUrl);
  }

  async sendPayout(toAddress: string, amount: Decimal): Promise<string> {
    if (!this.treasuryPrivKey) throw new Error('BSC_TREASURY_PRIVATE_KEY not set');

    const wallet = new ethers.Wallet(this.treasuryPrivKey, this.provider);

    if (this.tokenContract) {
      const contract = new ethers.Contract(this.tokenContract, ERC20_ABI, wallet);
      const decimals: number = await contract.decimals();
      const amountRaw = BigInt(amount.mul(new Decimal(10).pow(decimals)).toFixed(0));
      const tx = await contract.transfer(toAddress, amountRaw);
      const receipt = await tx.wait();
      this.logger.log(`BSC token payout sent: ${receipt.hash}`);
      return receipt.hash;
    } else {
      // Native BNB
      const gasPrice = (await this.provider.getFeeData()).gasPrice ?? ethers.parseUnits('5', 'gwei');
      const gasLimit = 21_000n;
      const tx = await wallet.sendTransaction({
        to: toAddress,
        value: ethers.parseEther(amount.toString()),
        gasLimit,
        gasPrice,
      });
      const receipt = await tx.wait();
      this.logger.log(`BSC native payout sent: ${receipt!.hash}`);
      return receipt!.hash;
    }
  }
}
