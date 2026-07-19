import { Module } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { AuthService } from './modules/auth/auth.service';
import { AuthController } from './modules/auth/auth.controller';
import { LedgerService } from './modules/ledger/ledger.service';
import { WalletService } from './modules/wallet/wallet.service';
import { WebhookService } from './modules/webhook/webhook.service';
import { SweepService } from './modules/sweep/sweep.service';
import { InvoiceService } from './modules/invoice/invoice.service';
import { InvoiceController } from './modules/invoice/invoice.controller';
import { InvoicePublicController } from './modules/invoice/invoice.public.controller';
import { SettlementService } from './modules/settlement/settlement.service';
import { SettlementController } from './modules/settlement/settlement.controller';
import { DeveloperService } from './modules/developer/developer.service';
import { DeveloperController } from './modules/developer/developer.controller';
import { DeveloperApiController } from './modules/developer/developer-api.controller';
import { PricingModule } from './modules/pricing/pricing.module';

// Multi-chain listeners
import { BlockchainListenerService } from './modules/listener/listener.service';
import { TronListener } from './modules/listener/chains/tron.listener';
import { BitcoinListener } from './modules/listener/chains/bitcoin.listener';
import { BscListener } from './modules/listener/chains/bsc.listener';
import { SolanaListener } from './modules/listener/chains/solana.listener';
import { TonListener } from './modules/listener/chains/ton.listener';

@Module({
  imports: [PricingModule],
  controllers: [
    AuthController,
    InvoiceController,
    InvoicePublicController,
    SettlementController,
    DeveloperController,
    DeveloperApiController,
  ],
  providers: [
    PrismaService,
    AuthService,
    LedgerService,
    WalletService,
    WebhookService,
    SweepService,
    InvoiceService,
    SettlementService,
    DeveloperService,

    // Orchestrator (backwards compat)
    BlockchainListenerService,

    // Per-chain listeners (each self-starts via OnModuleInit)
    TronListener,
    BitcoinListener,
    BscListener,
    SolanaListener,
    TonListener,
  ],
  exports: [
    PrismaService,
    AuthService,
    LedgerService,
    WalletService,
    BlockchainListenerService,
    WebhookService,
    SweepService,
    InvoiceService,
    DeveloperService,
  ],
})
export class AppModule {}
