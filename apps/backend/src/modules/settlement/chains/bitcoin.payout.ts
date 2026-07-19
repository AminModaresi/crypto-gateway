import { Logger } from '@nestjs/common';
import { Decimal } from '@prisma/client/runtime/library';
import axios from 'axios';
import * as bitcoin from 'bitcoinjs-lib';
import * as ecc from 'tiny-secp256k1';
import { ECPairFactory } from 'ecpair';

const ECPair = ECPairFactory(ecc);

/**
 * Sends BTC from treasury hot wallet to merchant.
 * Uses Mempool.space API for UTXO fetching and broadcast.
 *
 * ENV:
 *   BTC_API_URL              — Mempool.space API base
 *   BTC_NETWORK              — 'mainnet' | 'testnet'
 *   BTC_TREASURY_ADDRESS     — treasury address (for UTXO lookup)
 *   BTC_TREASURY_PRIVATE_KEY — treasury WIF or hex private key
 */
export class BitcoinPayoutHandler {
  private readonly logger = new Logger(BitcoinPayoutHandler.name);

  private readonly apiUrl          = process.env.BTC_API_URL || 'https://mempool.space/testnet/api';
  private readonly networkName     = process.env.BTC_NETWORK || 'testnet';
  private readonly treasuryAddress = process.env.BTC_TREASURY_ADDRESS     || '';
  private readonly treasuryPrivKey = process.env.BTC_TREASURY_PRIVATE_KEY || '';

  private get btcNetwork() {
    return this.networkName === 'mainnet'
      ? bitcoin.networks.bitcoin
      : bitcoin.networks.testnet;
  }

  async sendPayout(toAddress: string, amount: Decimal): Promise<string> {
    if (!this.treasuryPrivKey) throw new Error('BTC_TREASURY_PRIVATE_KEY not set');
    if (!this.treasuryAddress) throw new Error('BTC_TREASURY_ADDRESS not set');

    bitcoin.initEccLib(ecc);

    let keyPair;
    try {
      keyPair = ECPair.fromWIF(this.treasuryPrivKey.trim(), this.btcNetwork);
    } catch {
      keyPair = ECPair.fromPrivateKey(
        Buffer.from(this.treasuryPrivKey.trim().replace('0x', ''), 'hex'),
        { network: this.btcNetwork },
      );
    }

    // Fetch UTXOs for treasury address
    const utxoRes = await axios.get(`${this.apiUrl}/address/${this.treasuryAddress}/utxo`, { timeout: 10_000 });
    const utxos: any[] = utxoRes.data || [];
    if (utxos.length === 0) throw new Error('Treasury has no UTXOs');

    // Fee rate
    let feeRate = 5;
    try {
      const feeRes = await axios.get(`${this.apiUrl}/v1/fees/recommended`, { timeout: 5_000 });
      feeRate = feeRes.data?.halfHourFee || feeRate;
    } catch { /* fallback */ }

    const targetSats = amount.mul(100_000_000).toFixed(0);
    const psbt = new bitcoin.Psbt({ network: this.btcNetwork });

    let inputSats = 0;
    const selectedUtxos: any[] = [];

    // Greedy UTXO selection
    for (const utxo of utxos.sort((a: any, b: any) => b.value - a.value)) {
      selectedUtxos.push(utxo);
      inputSats += utxo.value;
      const estimatedFee = (selectedUtxos.length * 148 + 2 * 34 + 10) * feeRate;
      if (inputSats >= parseInt(targetSats) + estimatedFee) break;
    }

    for (const utxo of selectedUtxos) {
      const txHex = await axios.get(`${this.apiUrl}/tx/${utxo.txid}/hex`, { timeout: 10_000 });
      psbt.addInput({
        hash: utxo.txid,
        index: utxo.vout,
        nonWitnessUtxo: Buffer.from(txHex.data, 'hex'),
      });
    }

    const estimatedFee = (selectedUtxos.length * 148 + 2 * 34 + 10) * feeRate;
    const outputSats = parseInt(targetSats);
    const changeSats = inputSats - outputSats - estimatedFee;

    psbt.addOutput({ address: toAddress, value: BigInt(outputSats) });
    if (changeSats > 546) {
      psbt.addOutput({ address: this.treasuryAddress, value: BigInt(changeSats) });
    }

    for (let i = 0; i < selectedUtxos.length; i++) {
      psbt.signInput(i, keyPair);
    }
    psbt.finalizeAllInputs();

    const rawTx = psbt.extractTransaction().toHex();
    const broadcastRes = await axios.post(`${this.apiUrl}/tx`, rawTx, {
      headers: { 'Content-Type': 'text/plain' },
      timeout: 15_000,
    });

    const txid = broadcastRes.data as string;
    this.logger.log(`BTC payout sent: ${txid}`);
    return txid;
  }
}
