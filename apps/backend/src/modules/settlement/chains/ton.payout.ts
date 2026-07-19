import { Logger } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import { TonClient, WalletContractV4, internal, toNano } from '@ton/ton';
import { mnemonicToPrivateKey, keyPairFromSeed } from '@ton/crypto';
import { Address } from '@ton/core';

/**
 * Sends TON (or Jetton tokens) from the treasury hot wallet to the merchant.
 *
 * ENV:
 *   TON_API_URL                  — default: https://testnet.toncenter.com/api/v2
 *   TON_API_KEY                  — optional TON Center API key
 *   TON_TREASURY_PRIVATE_KEY     — treasury wallet seed as hex (ed25519)
 */
export class TonPayoutHandler {
  private readonly logger = new Logger(TonPayoutHandler.name);

  private readonly apiUrl          = process.env.TON_API_URL || 'https://testnet.toncenter.com/api/v2';
  private readonly apiKey          = process.env.TON_API_KEY || '';
  private readonly treasuryPrivKey = process.env.TON_TREASURY_PRIVATE_KEY || '';

  private get client() {
    return new TonClient({
      endpoint: this.apiUrl,
      apiKey: this.apiKey || undefined,
    });
  }

  async sendPayout(toAddress: string, amount: Decimal): Promise<string> {
    let keyPair;
    const privKeyTrimmed = this.treasuryPrivKey.trim();
    if (privKeyTrimmed.includes(' ')) {
      const words = privKeyTrimmed.split(/\s+/);
      keyPair = await mnemonicToPrivateKey(words);
    } else {
      keyPair = keyPairFromSeed(Buffer.from(privKeyTrimmed, 'hex'));
    }

    const wallet = WalletContractV4.create({
      workchain: 0,
      publicKey: keyPair.publicKey,
    });

    const contract = this.client.open(wallet);
    const seqno = await contract.getSeqno();

    const sendAmountNano = toNano(amount.toString());
    const to = Address.parse(toAddress);

    await contract.sendTransfer({
      seqno,
      secretKey: keyPair.secretKey,
      messages: [
        internal({
          to,
          value: sendAmountNano,
          bounce: false,
          body: 'payout',
        }),
      ],
    });

    // TON doesn't return txHash synchronously — return a deterministic identifier
    const txId = `ton:payout:${toAddress}:${seqno}`;
    this.logger.log(`TON payout sent: ${txId}`);
    return txId;
  }
}
