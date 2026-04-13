import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GST_RATE, TDS_RATE } from '@skillwin/shared';
import { PricingFormula } from '@skillwin/shared';
import { CreatePricingConfigDto } from './dto/create-pricing-config.dto';
import { UpdatePricingConfigDto } from './dto/update-pricing-config.dto';

@Injectable()
export class PricingService {
  private readonly logger = new Logger(PricingService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── Entry Fee Calculation ─────────────────────────────────────
  //
  // Given the property's internal (owner) price, the max number of
  // tournament participants, and the service-fee percentage, compute
  // the per-player entry fee inclusive of 28% GST.

  calculateEntryFee(
    internalPrice: number,
    maxParticipants: number,
    serviceFeePct: number,
  ): PricingFormula {
    // Total revenue the platform needs to collect (property cost + service fee)
    const totalNeeded = internalPrice + (internalPrice * serviceFeePct) / 100;

    // Per-player share before GST
    const entryFeeBeforeGST = Math.ceil(totalNeeded / maxParticipants);

    // Final entry fee inclusive of 28% GST
    const entryFee = Math.ceil(entryFeeBeforeGST * (1 + GST_RATE / 100));

    // GST component embedded in the entry fee
    const gstAmount = Math.round((entryFee - entryFee / (1 + GST_RATE / 100)) * 100) / 100;

    // Total collected across all participants
    const totalCollected = entryFee * maxParticipants;

    // Platform fee = whatever remains after paying the owner and GST
    const totalGst = Math.round((totalCollected - totalCollected / (1 + GST_RATE / 100)) * 100) / 100;
    const platformFee = Math.round((totalCollected - internalPrice - totalGst) * 100) / 100;

    // TDS on the property prize (Section 194BA)
    const { tdsAmount } = this.calculateTdsOnWinnings(internalPrice, entryFee);

    this.logger.debug(
      `Pricing: internalPrice=${internalPrice}, participants=${maxParticipants}, ` +
        `serviceFeePct=${serviceFeePct}, entryFee=${entryFee}, gst=${gstAmount}`,
    );

    return {
      entryFee,
      entryFeeBeforeGST,
      gstAmount,
      ownerPayout: internalPrice,
      platformFee,
      tdsOnWinnings: tdsAmount,
      totalCollected,
    };
  }

  // ── Revenue Split ─────────────────────────────────────────────
  //
  // After a tournament completes, split the total collection into
  // the owner payout, GST payable to government, and platform revenue.

  calculateRevenueSplit(
    totalCollected: number,
    internalPrice: number,
    gstRate: number = GST_RATE,
  ): { ownerPayout: number; platformRevenue: number; gstAmount: number } {
    const gstAmount = Math.round((totalCollected - totalCollected / (1 + gstRate / 100)) * 100) / 100;
    const ownerPayout = internalPrice;
    const platformRevenue = Math.round((totalCollected - internalPrice - gstAmount) * 100) / 100;

    this.logger.debug(
      `RevenueSplit: collected=${totalCollected}, owner=${ownerPayout}, ` +
        `platform=${platformRevenue}, gst=${gstAmount}`,
    );

    return { ownerPayout, platformRevenue, gstAmount };
  }

  // ── TDS on Winnings (Section 194BA) ───────────────────────────
  //
  // When a player wins a property worth `prizeWorth` and paid `entryFee`
  // to participate, TDS at 30% is deducted on net winnings only.

  calculateTdsOnWinnings(
    prizeWorth: number,
    entryFee: number,
  ): { netWinnings: number; tdsAmount: number } {
    const netWinnings = prizeWorth - entryFee;
    const tdsAmount = netWinnings > 0 ? Math.round(netWinnings * (TDS_RATE / 100) * 100) / 100 : 0;

    return { netWinnings: Math.max(netWinnings, 0), tdsAmount };
  }

  // ── Pricing Config CRUD ───────────────────────────────────────

  async getPricingConfig(propertyType: string) {
    const config = await this.prisma.pricingConfig.findFirst({
      where: { propertyType, isActive: true },
    });

    if (!config) {
      throw new NotFoundException(`No active pricing config for property type: ${propertyType}`);
    }

    return {
      ...config,
      minPrice: Number(config.minPrice),
      maxPrice: Number(config.maxPrice),
      serviceFeePct: Number(config.serviceFeePct),
      gstRate: Number(config.gstRate),
      platformFeePct: Number(config.platformFeePct),
    };
  }

  async getAllConfigs() {
    const configs = await this.prisma.pricingConfig.findMany({
      where: { isActive: true },
      orderBy: { propertyType: 'asc' },
    });

    return configs.map((config) => ({
      ...config,
      minPrice: Number(config.minPrice),
      maxPrice: Number(config.maxPrice),
      serviceFeePct: Number(config.serviceFeePct),
      gstRate: Number(config.gstRate),
      platformFeePct: Number(config.platformFeePct),
    }));
  }

  async createConfig(dto: CreatePricingConfigDto) {
    const config = await this.prisma.pricingConfig.create({
      data: {
        propertyType: dto.propertyType,
        minPrice: dto.minPrice,
        maxPrice: dto.maxPrice,
        serviceFeePct: dto.serviceFeePct,
        platformFeePct: dto.platformFeePct,
        gstRate: dto.gstRate ?? GST_RATE,
      },
    });

    this.logger.log(`Pricing config created: id=${config.id}, type=${dto.propertyType}`);

    return {
      ...config,
      minPrice: Number(config.minPrice),
      maxPrice: Number(config.maxPrice),
      serviceFeePct: Number(config.serviceFeePct),
      gstRate: Number(config.gstRate),
      platformFeePct: Number(config.platformFeePct),
    };
  }

  async updateConfig(id: string, dto: UpdatePricingConfigDto) {
    const existing = await this.prisma.pricingConfig.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Pricing config not found: ${id}`);
    }

    const config = await this.prisma.pricingConfig.update({
      where: { id },
      data: {
        ...(dto.propertyType !== undefined && { propertyType: dto.propertyType }),
        ...(dto.minPrice !== undefined && { minPrice: dto.minPrice }),
        ...(dto.maxPrice !== undefined && { maxPrice: dto.maxPrice }),
        ...(dto.serviceFeePct !== undefined && { serviceFeePct: dto.serviceFeePct }),
        ...(dto.platformFeePct !== undefined && { platformFeePct: dto.platformFeePct }),
        ...(dto.gstRate !== undefined && { gstRate: dto.gstRate }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      },
    });

    this.logger.log(`Pricing config updated: id=${id}`);

    return {
      ...config,
      minPrice: Number(config.minPrice),
      maxPrice: Number(config.maxPrice),
      serviceFeePct: Number(config.serviceFeePct),
      gstRate: Number(config.gstRate),
      platformFeePct: Number(config.platformFeePct),
    };
  }
}
