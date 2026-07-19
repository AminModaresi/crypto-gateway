/**
 * BlockchainListenerService — orchestrates all per-chain listeners.
 * Each chain has its own listener class under ./chains/
 *
 * This service is kept for backwards compatibility as a NestJS provider.
 * The actual work is done by: TronListener, BitcoinListener, BscListener,
 * SolanaListener, TonListener — all registered in AppModule.
 */
import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class BlockchainListenerService {
  private readonly logger = new Logger(BlockchainListenerService.name);

  constructor() {
    this.logger.log(
      'Multi-chain BlockchainListenerService initialized. ' +
      'Active listeners: TRON, Bitcoin, BSC, Solana, TON',
    );
  }
}
