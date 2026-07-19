import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class ApiKeyAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'];

    if (!apiKey || typeof apiKey !== 'string') {
      throw new UnauthorizedException('Missing or invalid x-api-key header.');
    }

    // 1. Hash the key with SHA-256 to search the database
    const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex');

    // 2. Query the ApiKey registry
    const keyRecord = await this.prisma.apiKey.findUnique({
      where: { keyHash },
      include: { merchant: true },
    });

    if (!keyRecord || !keyRecord.isActive) {
      throw new UnauthorizedException('API Key is invalid or has been revoked.');
    }

    if (keyRecord.expiresAt && new Date() > keyRecord.expiresAt) {
      throw new UnauthorizedException('API Key has expired.');
    }

    // 3. Atomically update the last used timestamp
    await this.prisma.apiKey.update({
      where: { id: keyRecord.id },
      data: { lastUsedAt: new Date() },
    });

    // 4. Attach merchant user identity context to request
    request.user = {
      id: keyRecord.merchantId,
      email: keyRecord.merchant.email,
      role: 'DEVELOPER',
    };

    return true;
  }
}
