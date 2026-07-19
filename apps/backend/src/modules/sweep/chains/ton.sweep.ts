import { Logger } from '@nestjs/common';
import { WalletService } from '../../wallet/wallet.service';
import { Decimal } from '@prisma/client/runtime/library';
import axios from 'axios';
import { TonClient, WalletContractV4, internal, toNano, fromNano } from '@ton/ton';
import { mnemonicToPrivateKey, keyPairFromSeed } from '@ton/crypto';
import { Address } from '@ton/core';

/**
 * TON sweep handler.
 * Uses @ton/ton SDK with TON Center API.
 *
 * ENV:
 *   TON_API_URL          — default: https://testnet.toncenter.com/api/v2
 *   TON_API_KEY          — optional TON Center API key
 *   TON_TREASURY_ADDRESS — your TON treasury wallet address
 *   TON_JETTON_MASTER    — optional Jetton master contract to sweep tokens
 */
export class TonSweepHandler {
  private readonly logger = new Logger(TonSweepHandler.name);

  private readonly apiUrl        = process.env.TON_API_URL || 'https://testnet.toncenter.com/api/v2';
  private readonly apiKey        = process.env.TON_API_KEY || '';
  private readonly treasuryAddr  = process.env.TON_TREASURY_ADDRESS || '';
  private readonly jettonMaster  = process.env.TON_JETTON_MASTER || '';

  private get client() {
    return new TonClient({
      endpoint: this.apiUrl,
      apiKey: this.apiKey || undefined,
    });
  }

  constructor(private readonly walletService: WalletService) {}

  async getBalance(address: string): Promise<Decimal> {
    try {
      const headers = this.apiKey ? { 'X-API-Key': this.apiKey } : {};

      if (this.jettonMaster) {
        // Jetton balance via TON Center REST
        const res = await axios.get(`${this.apiUrl}/getTokenData`, {
          headers,
          params: { address },
          timeout: 10_000,
        });
        const balanceNano: string = res.data?.result?.jetton_balance || '0';
        return new Decimal(balanceNano).div(1_000_000); // assume 6 decimals for USDT
      } else {
        const res = await axios.get(`${this.apiUrl}/getAddressBalance`, {
          headers,
          params: { address },
          timeout: 10_000,
        });
        const nanotons: string = res.data?.result || '0';
        return new Decimal(fromNano(nanotons));
      }
    } catch (err) {
      this.logger.error(`TON balance check failed for ${address}: ${err.message}`);
      return new Decimal(0);
    }
  }

  async executeSweep(
    derivationIndex: number,
    fromAddress: string,
    amount: Decimal,
    _invoiceId: string,
  ): Promise<string> {
    const { privateKey } = this.walletService.deriveTonAddress(derivationIndex);

    // Derive keypair from our stored private key seed
    // For TON we stored the raw ed25519 seed as hex
    const keyPair = keyPairFromSeed(Buffer.from(privateKey, 'hex'));

    const wallet = WalletContractV4.create({
      workchain: 0,
      publicKey: keyPair.publicKey,
    });

    const contract = this.client.open(wallet);
    const seqno = await contract.getSeqno();

    // Keep 0.05 TON for fees
    const reserveNano = toNano('0.05');
    const sendAmountNano = toNano(amount.toString()) - reserveNano;

    if (sendAmountNano <= 0n) {
      throw new Error('TON balance too low after reserving fee');
    }

    const toAddress = Address.parse(this.treasuryAddr);

    await contract.sendTransfer({
      seqno,
      secretKey: keyPair.secretKey,
      messages: [
        internal({
          to: toAddress,
          value: sendAmountNano,
          bounce: false,
          body: 'sweep',
        }),
      ],
    });

    // TON doesn't return txHash synchronously — return a deterministic identifier
    const txId = `ton:sweep:${fromAddress}:${seqno}`;
    return txId;
  }
}
