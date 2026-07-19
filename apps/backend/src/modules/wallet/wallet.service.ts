import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as crypto from 'crypto';
import * as bip39 from 'bip39';
import { HDNodeWallet } from 'ethers';
import { PrismaService } from '../../prisma/prisma.service';
import { CryptoNetwork } from '../../common/constants/supported-cryptos';

export interface DerivedAddress {
  address: string;
  privateKey: string;
  network: CryptoNetwork;
}

@Injectable()
export class WalletService implements OnModuleInit {
  private readonly logger = new Logger(WalletService.name);
  private masterNode: HDNodeWallet;
  private masterSeed: Buffer;

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    this.initializeMasterWallet();
  }

  private initializeMasterWallet() {
    const encryptedMnemonic = process.env.HD_WALLET_MASTER_SEED_ENC;
    const encryptionKey = process.env.HD_WALLET_ENC_KEY;
    const iv = process.env.HD_WALLET_ENC_IV;

    let mnemonic: string;

    if (!encryptedMnemonic || !encryptionKey || !iv) {
      this.logger.warn(
        'HD Mnemonic environment variables are missing. Generating a temporary local BIP39 master wallet for development.',
      );
      mnemonic = bip39.generateMnemonic();
    } else {
      try {
        const decipher = crypto.createDecipheriv(
          'aes-256-gcm',
          Buffer.from(encryptionKey, 'hex'),
          Buffer.from(iv, 'hex'),
        );
        let decrypted = decipher.update(encryptedMnemonic, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        mnemonic = decrypted;
      } catch (error) {
        this.logger.error('Failed to decrypt Master HD Wallet:', error);
        throw new Error('Master wallet initialization failed.');
      }
    }

    this.masterSeed = bip39.mnemonicToSeedSync(mnemonic);
    this.masterNode = HDNodeWallet.fromSeed(this.masterSeed);
    this.logger.log('HD Master Wallet derived successfully.');
  }

  /**
   * Derives a deposit address for the given network and index.
   */
  deriveAddress(network: CryptoNetwork, index: number): DerivedAddress {
    switch (network) {
      case CryptoNetwork.BITCOIN:
        return { ...this.deriveBitcoinAddress(index), network };
      case CryptoNetwork.BSC:
        return { ...this.deriveEvmAddress(index), network };
      case CryptoNetwork.SOLANA:
        return { ...this.deriveSolanaAddress(index), network };
      case CryptoNetwork.TON:
        return { ...this.deriveTonAddress(index), network };
      case CryptoNetwork.TRON:
        return { ...this.deriveTronAddress(index), network };
      default:
        throw new Error(`Unsupported network: ${network}`);
    }
  }

  /** Bitcoin — BIP44 m/44'/0'/0'/0/index */
  deriveBitcoinAddress(index: number): { address: string; privateKey: string } {
    const path = `m/44'/0'/0'/0/${index}`;
    const childNode = this.masterNode.derivePath(path);
    const pubKey = this.getCompressedPublicKey(childNode);
    const hash160 = this.hash160(pubKey);
    const payload = Buffer.concat([Buffer.from([0x00]), hash160]);
    return {
      address: this.base58CheckEncode(payload),
      privateKey: childNode.privateKey,
    };
  }

  /** BNB Smart Chain — BIP44 m/44'/60'/0'/0/index (EVM-compatible) */
  deriveEvmAddress(index: number): { address: string; privateKey: string } {
    const path = `m/44'/60'/0'/0/${index}`;
    const childNode = this.masterNode.derivePath(path);
    return {
      address: childNode.address,
      privateKey: childNode.privateKey,
    };
  }

  /** Solana — ed25519 derived from master seed */
  deriveSolanaAddress(index: number): { address: string; privateKey: string } {
    const seed32 = this.deriveEd25519Seed('solana', index);
    const { publicKeyRaw, privateKeyHex } = this.ed25519KeypairFromSeed(seed32);
    return {
      address: this.base58Encode(publicKeyRaw),
      privateKey: privateKeyHex,
    };
  }

  /** TON — ed25519 wallet v4 style address */
  deriveTonAddress(index: number): { address: string; privateKey: string } {
    const seed32 = this.deriveEd25519Seed('ton', index);
    const { publicKeyRaw, privateKeyHex } = this.ed25519KeypairFromSeed(seed32);
    const address = this.tonFriendlyAddress(publicKeyRaw);
    return { address, privateKey: privateKeyHex };
  }

  /** TRON — BIP44 m/44'/195'/0'/0/index */
  deriveTronAddress(index: number): { address: string; privateKey: string } {
    const path = `m/44'/195'/0'/0/${index}`;
    const childNode = this.masterNode.derivePath(path);
    const address = this.publicKeyToTronAddress(childNode.signingKey.publicKey);
    return { address, privateKey: childNode.privateKey };
  }

  /**
   * Allocates a fresh deposit address for a specific network.
   */
  async allocateAddress(network: CryptoNetwork): Promise<{ id: string; address: string; derivationIndex: number; network: CryptoNetwork }> {
    return this.prisma.$transaction(async (tx) => {
      const maxIndexAgg = await tx.walletAddress.aggregate({
        where: { network },
        _max: { derivationIndex: true },
      });

      const nextIndex = (maxIndexAgg._max.derivationIndex ?? -1) + 1;
      const { address } = this.deriveAddress(network, nextIndex);

      const walletAddress = await tx.walletAddress.create({
        data: {
          address,
          network,
          derivationIndex: nextIndex,
          isAllocated: true,
          allocatedAt: new Date(),
        },
      });

      this.logger.log(`Allocated ${network} address ${address} at index ${nextIndex}`);
      return {
        id: walletAddress.id,
        address: walletAddress.address,
        derivationIndex: walletAddress.derivationIndex,
        network: walletAddress.network as CryptoNetwork,
      };
    });
  }

  // ─── Cryptographic helpers ───

  private deriveEd25519Seed(domain: string, index: number): Buffer {
    return crypto
      .createHmac('sha512', `${domain}-hd-derive`)
      .update(this.masterSeed)
      .update(Buffer.from(index.toString()))
      .digest()
      .slice(0, 32);
  }

  private ed25519KeypairFromSeed(seed32: Buffer): { publicKeyRaw: Buffer; privateKeyHex: string } {
    const pkcs8Prefix = Buffer.from('302e020100300506032b657004220420', 'hex');
    const der = Buffer.concat([pkcs8Prefix, seed32]);
    const privateKey = crypto.createPrivateKey({ key: der, format: 'der', type: 'pkcs8' });
    const publicKey = crypto.createPublicKey(privateKey);
    const spki = publicKey.export({ format: 'der', type: 'spki' }) as Buffer;
    const publicKeyRaw = spki.slice(-32);
    return { publicKeyRaw, privateKeyHex: seed32.toString('hex') };
  }

  private tonFriendlyAddress(publicKeyRaw: Buffer): string {
    const wc = Buffer.from([0x00]); // workchain 0, non-bounceable flag in first byte of tag
    const tag = Buffer.from([0x51]); // non-bounceable
    const addr = Buffer.concat([tag, wc, publicKeyRaw]);
    const crc = this.crc16(addr);
    const full = Buffer.concat([addr, crc]);
    return full.toString('base64url');
  }

  private crc16(data: Buffer): Buffer {
    let crc = 0;
    for (const byte of data) {
      crc ^= byte << 8;
      for (let i = 0; i < 8; i++) {
        crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      }
      crc &= 0xffff;
    }
    const buf = Buffer.alloc(2);
    buf.writeUInt16BE(crc);
    return buf;
  }

  private getCompressedPublicKey(node: HDNodeWallet): Buffer {
    const pubKeyHex = node.signingKey.publicKey;
    const clean = pubKeyHex.startsWith('0x') ? pubKeyHex.slice(2) : pubKeyHex;
    const raw = clean.startsWith('04') ? clean.slice(2) : clean;
    const x = Buffer.from(raw.slice(0, 64), 'hex');
    const y = Buffer.from(raw.slice(64), 'hex');
    const prefix = y[y.length - 1] % 2 === 0 ? 0x02 : 0x03;
    return Buffer.concat([Buffer.from([prefix]), x]);
  }

  private hash160(buffer: Buffer): Buffer {
    const sha = crypto.createHash('sha256').update(buffer).digest();
    return crypto.createHash('ripemd160').update(sha).digest();
  }

  private base58CheckEncode(payload: Buffer): string {
    const checksum = crypto.createHash('sha256').update(
      crypto.createHash('sha256').update(payload).digest(),
    ).digest().slice(0, 4);
    return this.base58Encode(Buffer.concat([payload, checksum]));
  }

  private publicKeyToTronAddress(publicKeyHex: string): string {
    const cleanPubKey = publicKeyHex.startsWith('0x') ? publicKeyHex.slice(2) : publicKeyHex;
    const rawPubKey = cleanPubKey.startsWith('04') ? cleanPubKey.slice(2) : cleanPubKey;
    const keccakHash = this.keccak256(Buffer.from(rawPubKey, 'hex'));
    const addressBuffer = keccakHash.slice(-20);
    const tronAddressBuffer = Buffer.concat([Buffer.from([0x41]), addressBuffer]);
    const sha256_1 = crypto.createHash('sha256').update(tronAddressBuffer).digest();
    const sha256_2 = crypto.createHash('sha256').update(sha256_1).digest();
    const checksum = sha256_2.slice(0, 4);
    return this.base58Encode(Buffer.concat([tronAddressBuffer, checksum]));
  }

  private keccak256(buffer: Buffer): Buffer {
    const sha3 = require('js-sha3');
    return Buffer.from(sha3.keccak_256.arrayBuffer(buffer));
  }

  private base58Encode(buffer: Buffer): string {
    const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let x = BigInt('0x' + buffer.toString('hex'));
    const base = BigInt(58);
    let result = '';
    while (x > 0) {
      const remainder = x % base;
      x = x / base;
      result = ALPHABET[Number(remainder)] + result;
    }
    for (let i = 0; i < buffer.length && buffer[i] === 0; i++) {
      result = '1' + result;
    }
    return result;
  }
}
