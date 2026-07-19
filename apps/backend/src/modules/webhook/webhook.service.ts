import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import axios from 'axios';
import * as crypto from 'crypto';

export interface WebhookEventPayload {
  eventId: string;
  eventType: 'invoice.detected' | 'invoice.confirmed' | 'invoice.expired';
  timestamp: string;
  data: {
    invoiceId: string;
    merchantId: string;
    amount: string;
    amountPaid: string;
    currency: string;
    status: string;
    walletAddress: string;
    metadata?: any;
  };
}

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Triggers a webhook event to a merchant.
   * Signs the payload and executes the HTTP request, scheduling retries on failure.
   */
  async triggerWebhook(invoiceId: string, eventType: 'invoice.detected' | 'invoice.confirmed' | 'invoice.expired') {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        merchant: {
          include: {
            webhookConfigs: {
              where: { isActive: true },
            },
          },
        },
        walletAddress: true,
      },
    });

    if (!invoice || !invoice.merchant) {
      this.logger.error(`Failed to trigger webhook: Invoice or Merchant not found for ID ${invoiceId}`);
      return;
    }

    const configs = invoice.merchant.webhookConfigs;
    if (configs.length === 0) {
      this.logger.debug(`No active webhook configuration found for merchant ${invoice.merchantId}`);
      return;
    }

    // Build standard payload
    const payload: WebhookEventPayload = {
      eventId: crypto.randomUUID(),
      eventType,
      timestamp: new Date().toISOString(),
      data: {
        invoiceId: invoice.id,
        merchantId: invoice.merchantId,
        amount: invoice.amount.toString(),
        amountPaid: invoice.amountPaid.toString(),
        currency: invoice.currency,
        status: invoice.status,
        walletAddress: invoice.walletAddress.address,
        metadata: invoice.metadata,
      },
    };

    for (const config of configs) {
      // Create initial delivery record
      const delivery = await this.prisma.webhookDelivery.create({
        data: {
          invoiceId: invoice.id,
          url: config.url,
          payload: payload as any,
          status: 'RETRYING',
          retryCount: 0,
        },
      });

      // Dispatch asynchronously
      this.sendWebhookRequest(delivery.id, config.url, payload, config.secret);
    }
  }

  /**
   * Helper that executes the HTTP request with HMAC signing and handles retry flows.
   */
  private async sendWebhookRequest(
    deliveryId: string,
    url: string,
    payload: WebhookEventPayload,
    secret: string,
    currentRetry = 0,
  ) {
    const stringifiedPayload = JSON.stringify(payload);
    const timestamp = Date.now().toString();

    // 1. Calculate HMAC-SHA256 signature
    const signature = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${stringifiedPayload}`)
      .digest('hex');

    try {
      this.logger.log(`Dispatching webhook payload to ${url} (Retry: ${currentRetry})`);

      const response = await axios.post(url, payload, {
        headers: {
          'Content-Type': 'application/json',
          'X-Gateway-Signature': signature,
          'X-Gateway-Timestamp': timestamp,
          'Idempotency-Key': `${payload.data.invoiceId}:${payload.eventType}`,
        },
        timeout: 10000, // 10-second timeout
      });

      // 2. Mark Delivery as SUCCESS
      await this.prisma.webhookDelivery.update({
        where: { id: deliveryId },
        data: {
          status: 'SUCCESS',
          statusCode: response.status,
          errorMessage: null,
          updatedAt: new Date(),
        },
      });

      this.logger.log(`Webhook delivery ${deliveryId} succeeded with status ${response.status}`);
    } catch (error) {
      const statusCode = error.response?.status || null;
      const errorMessage = error.message || 'Network Timeout';

      this.logger.warn(`Webhook delivery ${deliveryId} failed: ${errorMessage}`);

      const maxRetries = 5;
      if (currentRetry < maxRetries) {
        const nextRetry = currentRetry + 1;
        // Exponential backoff delay (e.g. 30s, 60s, 120s, 240s, 480s)
        const delaySeconds = Math.pow(2, nextRetry) * 15;
        const nextRetryAt = new Date();
        nextRetryAt.setSeconds(nextRetryAt.getSeconds() + delaySeconds);

        await this.prisma.webhookDelivery.update({
          where: { id: deliveryId },
          data: {
            status: 'RETRYING',
            statusCode,
            errorMessage,
            retryCount: nextRetry,
            nextRetryAt,
            updatedAt: new Date(),
          },
        });

        // Queue retry timeout inside our application process
        setTimeout(() => {
          this.sendWebhookRequest(deliveryId, url, payload, secret, nextRetry);
        }, delaySeconds * 1000);
      } else {
        // Mark as definitely FAILED
        await this.prisma.webhookDelivery.update({
          where: { id: deliveryId },
          data: {
            status: 'FAILED',
            statusCode,
            errorMessage: `Max retries reached. Last error: ${errorMessage}`,
            nextRetryAt: null,
            updatedAt: new Date(),
          },
        });

        this.logger.error(`Webhook delivery ${deliveryId} marked as FAILED. Max retries exhausted.`);
      }
    }
  }
}
