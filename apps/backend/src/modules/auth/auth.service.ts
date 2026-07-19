import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { LedgerService } from "../ledger/ledger.service";
import * as bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";
import * as crypto from "crypto";

@Injectable()
export class AuthService {
  private readonly jwtSecret =
    process.env.JWT_SECRET || "super-secret-key-12345";
  private readonly jwtRefreshSecret =
    process.env.JWT_REFRESH_SECRET || "refresh-super-secret-key-12345";

  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
  ) {}

  /**
   * Registers a new merchant in the system and automatically initializes their Ledger Accounts.
   */
  async register(email: string, passwordPlain: string, businessName: string) {
    // 1. Assert email is unique
    const existing = await this.prisma.merchant.findUnique({
      where: { email },
    });

    if (existing) {
      throw new BadRequestException("Merchant with this email already exists.");
    }

    // 2. Hash Password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(passwordPlain, saltRounds);

    return this.prisma.$transaction(async (tx) => {
      // 3. Create Merchant
      const merchant = await tx.merchant.create({
        data: {
          email,
          passwordHash,
          businessName,
          status: "ACTIVE",
        },
      });

      // 4. Initialize double-entry ledger accounts for this merchant
      // Unsettled liability account (funds received but not yet withdrawn)
      await tx.ledgerAccount.create({
        data: {
          merchantId: merchant.id,
          name: "UNSETTLED_FUNDS",
          type: "LIABILITY",
          currency: "USDT",
        },
      });

      // Settled liability account (funds marked for payout)
      await tx.ledgerAccount.create({
        data: {
          merchantId: merchant.id,
          name: "SETTLED_FUNDS",
          type: "LIABILITY",
          currency: "USDT",
        },
      });

      // Create initial API Keys for the merchant
      const plainApiKey = `tg_live_${crypto.randomUUID().replace(/-/g, "")}`;
      const hashedKey = crypto
        .createHash("sha256")
        .update(plainApiKey)
        .digest("hex");

      await tx.apiKey.create({
        data: {
          merchantId: merchant.id,
          name: "Default Live Key",
          keyHash: hashedKey,
          keyPrefix: plainApiKey.slice(0, 12),
        },
      });

      // Write audit log
      await tx.auditLog.create({
        data: {
          merchantId: merchant.id,
          action: "MERCHANT_REGISTERED",
          metadata: { email, businessName },
        },
      });

      return {
        id: merchant.id,
        email: merchant.email,
        businessName: merchant.businessName,
        status: merchant.status,
        apiKey: plainApiKey, // Only visible during registration
      };
    });
  }

  /**
   * Logs in a merchant and issues JWT access + refresh tokens.
   */
  async login(email: string, passwordPlain: string) {
    const merchant = await this.prisma.merchant.findUnique({
      where: { email },
    });

    if (!merchant || merchant.deletedAt) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    if (merchant.status === "SUSPENDED") {
      throw new UnauthorizedException("Merchant account is suspended.");
    }

    const isMatch = await bcrypt.compare(passwordPlain, merchant.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    // Generate tokens
    const accessToken = jwt.sign(
      { sub: merchant.id, email: merchant.email, role: "MERCHANT" },
      this.jwtSecret,
      { expiresIn: "15m" },
    );

    const refreshToken = jwt.sign({ sub: merchant.id }, this.jwtRefreshSecret, {
      expiresIn: "7d",
    });

    await this.prisma.auditLog.create({
      data: {
        merchantId: merchant.id,
        action: "MERCHANT_LOGGED_IN",
      },
    });

    return {
      accessToken,
      refreshToken,
      merchant: {
        id: merchant.id,
        email: merchant.email,
        businessName: merchant.businessName,
      },
    };
  }

  /**
   * Refreshes the short-lived JWT token.
   */
  async refreshToken(refreshToken: string) {
    try {
      const decoded = jwt.verify(refreshToken, this.jwtRefreshSecret) as {
        sub: string;
      };
      const merchant = await this.prisma.merchant.findUnique({
        where: { id: decoded.sub },
      });

      if (!merchant || merchant.status !== "ACTIVE") {
        throw new UnauthorizedException();
      }

      const accessToken = jwt.sign(
        { sub: merchant.id, email: merchant.email, role: "MERCHANT" },
        this.jwtSecret,
        { expiresIn: "15m" },
      );

      return { accessToken };
    } catch {
      throw new UnauthorizedException("Invalid or expired refresh token.");
    }
  }
}
