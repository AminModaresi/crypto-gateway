import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class DeveloperService {
  private readonly logger = new Logger(DeveloperService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generates a new SHA-256 API key for a merchant and returns the raw key once.
   */
  async createApiKey(merchantId: string, name: string) {
    const rawKeyPart = crypto.randomBytes(24).toString('hex');
    const rawKey = `cg_live_${rawKeyPart}`;
    const keyPrefix = `cg_live_${rawKeyPart.slice(0, 6)}`;
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

    const apiKey = await this.prisma.apiKey.create({
      data: {
        merchantId,
        name,
        keyHash,
        keyPrefix,
        isActive: true,
      },
    });

    return {
      rawKey,
      apiKey,
    };
  }

  /**
   * Lists all API Keys for a specific merchant.
   */
  async getApiKeys(merchantId: string) {
    return this.prisma.apiKey.findMany({
      where: { merchantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Revokes (deletes) an API Key.
   */
  async revokeApiKey(id: string, merchantId: string) {
    const key = await this.prisma.apiKey.findUnique({ where: { id } });

    if (!key || key.merchantId !== merchantId) {
      throw new NotFoundException('API Key not found.');
    }

    await this.prisma.apiKey.delete({ where: { id } });
    return { success: true };
  }

  /**
   * Configures a single webhook endpoint URL and rotates the HMAC signing secret.
   */
  async configureWebhook(merchantId: string, url: string) {
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      throw new BadRequestException('Webhook URL must be a valid HTTP or HTTPS endpoint.');
    }

    // Standard practice: support a single clean webhook config per merchant.
    // Clean old configs and create a fresh one.
    await this.prisma.webhookConfig.deleteMany({ where: { merchantId } });

    const secret = `whsec_${crypto.randomBytes(16).toString('hex')}`;
    return this.prisma.webhookConfig.create({
      data: {
        merchantId,
        url,
        secret,
        isActive: true,
      },
    });
  }

  /**
   * Retrieves the current webhook configuration for a merchant.
   */
  async getWebhookConfig(merchantId: string) {
    return this.prisma.webhookConfig.findFirst({
      where: { merchantId },
    });
  }

  /**
   * Fetches recent webhook deliveries for debugging.
   */
  async getWebhookDeliveries(merchantId: string) {
    return this.prisma.webhookDelivery.findMany({
      where: {
        invoice: {
          merchantId,
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  }
}
