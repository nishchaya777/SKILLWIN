import { Controller, Get, UseGuards } from '@nestjs/common';
import { AdminDashboardService } from './admin-dashboard.service';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';

@Controller('admin/dashboard')
@UseGuards(RolesGuard)
@Roles('super_admin', 'admin')
export class AdminDashboardController {
  constructor(private readonly dashboardService: AdminDashboardService) {}

  @Get('overview')
  getOverview() {
    return this.dashboardService.getOverview();
  }

  @Get('property-pipeline')
  getPropertyPipeline() {
    return this.dashboardService.getPropertyPipeline();
  }

  @Get('revenue')
  getRevenue() {
    return this.dashboardService.getRevenueBreakdown();
  }

  @Get('fraud-summary')
  getFraudSummary() {
    return this.dashboardService.getFraudSummary();
  }

  @Get('pending-actions')
  getPendingActions() {
    return this.dashboardService.getPendingActions();
  }

  @Get('user-growth')
  getUserGrowth() {
    return this.dashboardService.getUserGrowth();
  }

  @Get('game-stats')
  getGameStats() {
    return this.dashboardService.getGameStats();
  }
}
