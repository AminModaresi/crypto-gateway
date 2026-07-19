import { Logger } from '@nestjs/common';
import { WalletService } from '../../wallet/wallet.service';
import { Decimal } from '@prisma/client/runtime/library';
import axios from 'axios';
import * as bitcoin from 'bitcoinjs-lib';
import * as ecc from 'tiny-secp256k1';
import { ECPairFactory } from 'ecpair';

const ECPair = ECPairFactory(ecc);

/**
 * Bitcoin sweep handler.
 * Uses Mempool.space API for UTXO fetching and broadcast.
 *
 * ENV:
 *   BTC_API_URL           — Mempool.space API base (default: testnet)
 *   BTC_TREASURY_ADDRESS  — your Bitcoin treasury address
 *   BTC_NETWORK           — 'mainnet' | 'testnet' (default: 'testnet')
 */
export class BitcoinSweepHandler {
  private readonly logger = new Logger(BitcoinSweepHandler.name);

  private readonly apiUrl        = process.env.BTC_API_URL || 'https://mempool.space/testnet/api';
  private readonly treasuryAddr  = process.env.BTC_TREASURY_ADDRESS || '';
  private readonly networkName   = process.env.BTC_NETWORK || 'testnet';

  private get btcNetwork() {
    return this.networkName === 'mainnet'
      ? bitcoin.networks.bitcoin
      : bitcoin.networks.testnet;
  }

  constructor(private readonly walletService: WalletService) {}

  async getBalance(address: string): Promise<Decimal> {
    try {
      const res = await axios.get(`${this.apiUrl}/address/${address}`, { timeout: 10_000 });
      const stats = res.data?.chain_stats;
      if (!stats) return new Decimal(0);
      const satoshis = (stats.funded_txo_sum ?? 0) - (stats.spent_txo_sum ?? 0);
      return new Decimal(satoshis).div(100_000_000);
    } catch (err) {
      this.logger.error(`BTC balance check failed for ${address}: ${err.message}`);
      return new Decimal(0);
    }
  }

  async executeSweep(
    derivationIndex: number,
    fromAddress: string,
    amount: Decimal,
    _invoiceId: string,
  ): Promise<string> {
    const { privateKey } = this.walletService.deriveBitcoinAddress(derivationIndex);

    // Fetch UTXOs
    const utxoRes = await axios.get(`${this.apiUrl}/address/${fromAddress}/utxo`, { timeout: 10_000 });
    const utxos: any[] = utxoRes.data || [];

    if (utxos.length === 0) throw new Error(`No UTXOs for address ${fromAddress}`);

    // Fetch fee rate (sat/vB)
    let feeRate = 5; // sat/vB fallback
    try {
      const feeRes = await axios.get(`${this.apiUrl}/v1/fees/recommended`, { timeout: 5_000 });
      feeRate = feeRes.data?.halfHourFee || feeRate;
    } catch { /* use fallback */ }

    // Build transaction
    bitcoin.initEccLib(ecc);
    const keyPair = ECPair.fromPrivateKey(Buffer.from(privateKey.replace('0x', ''), 'hex'), {
      network: this.btcNetwork,
    });

    const psbt = new bitcoin.Psbt({ network: this.btcNetwork });

    let totalInputSats = 0;
    for (const utxo of utxos) {
      // Fetch raw tx hex for non-segwit inputs
      const txRes = await axios.get(`${this.apiUrl}/tx/${utxo.txid}/hex`, { timeout: 10_000 });
      psbt.addInput({
        hash: utxo.txid,
        index: utxo.vout,
        nonWitnessUtxo: Buffer.from(txRes.data, 'hex'),
      });
      totalInputSats += utxo.value;
    }

    // Estimate fee: ~(inputs*148 + outputs*34 + 10) * feeRate
    const estimatedSize = utxos.length * 148 + 2 * 34 + 10;
    const feeSats = estimatedSize * feeRate;
    const outputSats = totalInputSats - feeSats;

    if (outputSats <= 546) throw new Error('Output below dust limit after fees');

    psbt.addOutput({ address: this.treasuryAddr, value: BigInt(outputSats) });

    // Sign all inputs
    for (let i = 0; i < utxos.length; i++) {
      psbt.signInput(i, keyPair);
    }

    psbt.finalizeAllInputs();
    const rawTx = psbt.extractTransaction().toHex();

    // Broadcast
    const broadcastRes = await axios.post(`${this.apiUrl}/tx`, rawTx, {
      headers: { 'Content-Type': 'text/plain' },
      timeout: 15_000,
    });

    return broadcastRes.data as string; // txid
  }
}
