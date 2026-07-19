import { Logger } from '@nestjs/common';
import { WalletService } from '../../wallet/wallet.service';
import { Decimal } from '@prisma/client/runtime/library';
import { ethers } from 'ethers';

const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
];

export class BscSweepHandler {
  private readonly logger = new Logger(BscSweepHandler.name);
  private readonly provider: ethers.JsonRpcProvider;

  private readonly rpcUrl       = process.env.BSC_RPC_URL || 'https://bsc-testnet-rpc.publicnode.com';
  private readonly tokenContract = process.env.BSC_TOKEN_CONTRACT_ADDRESS || '';
  private readonly treasuryAddr  = process.env.BSC_TREASURY_ADDRESS || '';

  constructor(private readonly walletService: WalletService) {
    this.provider = new ethers.JsonRpcProvider(this.rpcUrl);
  }

  async getBalance(address: string): Promise<Decimal> {
    try {
      if (this.tokenContract) {
        const contract = new ethers.Contract(this.tokenContract, ERC20_ABI, this.provider);
        const decimals: number = await contract.decimals();
        const raw: bigint = await contract.balanceOf(address);
        return new Decimal(raw.toString()).div(new Decimal(10).pow(decimals));
      } else {
        // Native BNB
        const raw = await this.provider.getBalance(address);
        return new Decimal(ethers.formatEther(raw));
      }
    } catch (err) {
      this.logger.error(`BSC balance check failed for ${address}: ${err.message}`);
      return new Decimal(0);
    }
  }

  async executeSweep(
    derivationIndex: number,
    fromAddress: string,
    amount: Decimal,
    _invoiceId: string,
  ): Promise<string> {
    const { privateKey } = this.walletService.deriveEvmAddress(derivationIndex);
    const wallet = new ethers.Wallet(privateKey, this.provider);

    if (this.tokenContract) {
      const contract = new ethers.Contract(this.tokenContract, ERC20_ABI, wallet);
      const decimals: number = await contract.decimals();
      const amountRaw = BigInt(amount.mul(new Decimal(10).pow(decimals)).toFixed(0));
      const tx = await contract.transfer(this.treasuryAddr, amountRaw);
      const receipt = await tx.wait();
      return receipt.hash;
    } else {
      // Native BNB — keep a small amount for gas
      const gasPrice = (await this.provider.getFeeData()).gasPrice ?? ethers.parseUnits('5', 'gwei');
      const gasLimit = 21_000n;
      const gasCost = gasPrice * gasLimit;
      const valueRaw = ethers.parseEther(amount.toString());
      const valueToSend = valueRaw - gasCost;

      if (valueToSend <= 0n) throw new Error('Balance too low to cover gas');

      const tx = await wallet.sendTransaction({
        to: this.treasuryAddr,
        value: valueToSend,
        gasLimit,
        gasPrice,
      });
      const receipt = await tx.wait();
      return receipt!.hash;
    }
  }
}
