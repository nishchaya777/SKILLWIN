import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { PricingService } from './pricing.service';
import { CreatePricingConfigDto } from './dto/create-pricing-config.dto';
import { UpdatePricingConfigDto } from './dto/update-pricing-config.dto';
import { CalculatePricingDto } from './dto/calculate-pricing.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';

@Controller('pricing')
@UseGuards(RolesGuard)
@Roles('super_admin', 'admin')
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Get('config')
  getAllConfigs() {
    return this.pricingService.getAllConfigs();
  }

  @Post('config')
  createConfig(@Body() dto: CreatePricingConfigDto) {
    return this.pricingService.createConfig(dto);
  }

  @Put('config/:id')
  updateConfig(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePricingConfigDto,
  ) {
    return this.pricingService.updateConfig(id, dto);
  }

  @Post('calculate')
  calculatePricing(@Body() dto: CalculatePricingDto) {
    const serviceFeePct = dto.serviceFeePct ?? 15; // default 15% if not provided
    return this.pricingService.calculateEntryFee(
      dto.internalPrice,
      dto.maxParticipants,
      serviceFeePct,
    );
  }
}
