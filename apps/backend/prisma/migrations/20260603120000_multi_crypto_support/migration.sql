-- Multi-crypto payment gateway migration
-- Run: npx prisma migrate deploy (after placing in prisma/migrations/)

-- CreateEnum
CREATE TYPE "CryptoNetwork" AS ENUM ('BITCOIN', 'BSC', 'SOLANA', 'TON', 'TRON');

-- AlterTable: wallet_addresses
ALTER TABLE "wallet_addresses" ADD COLUMN "network" "CryptoNetwork" NOT NULL DEFAULT 'TRON';

-- Drop old unique constraint on derivationIndex if exists
ALTER TABLE "wallet_addresses" DROP CONSTRAINT IF EXISTS "wallet_addresses_derivationIndex_key";

-- Add composite unique constraint
CREATE UNIQUE INDEX "wallet_addresses_network_derivationIndex_key" ON "wallet_addresses"("network", "derivationIndex");

-- AlterTable: invoices
ALTER TABLE "invoices" ADD COLUMN "cryptoAmount" DECIMAL(36,18);
ALTER TABLE "invoices" ADD COLUMN "network" "CryptoNetwork";
ALTER TABLE "invoices" ALTER COLUMN "walletAddressId" DROP NOT NULL;
