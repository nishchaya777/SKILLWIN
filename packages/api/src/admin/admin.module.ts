import { Module } from '@nestjs/common';
import { AdminUsersController } from './admin-users.controller';
import { AdminKycController } from './admin-kyc.controller';
import { AdminFinanceController } from './admin-finance.controller';
import { AdminPropertyController } from './admin-property.controller';
import { AdminTransferController } from './admin-transfer.controller';
import { AdminOwnerController } from './admin-owner.controller';
import { AdminDashboardController } from './admin-dashboard.controller';
import { AdminUsersService } from './admin-users.service';
import { AdminKycService } from './admin-kyc.service';
import { AdminFinanceService } from './admin-finance.service';
import { AdminPropertyService } from './admin-property.service';
import { AdminTransferService } from './admin-transfer.service';
import { AdminWinnerService } from './admin-winner.service';
import { AdminOwnerService } from './admin-owner.service';
import { AdminDashboardService } from './admin-dashboard.service';
import { WalletModule } from '../wallet/wallet.module';
import { TdsModule } from '../tds/tds.module';
import { PricingModule } from '../pricing/pricing.module';
import { EscrowModule } from '../escrow/escrow.module';

@Module({
  imports: [WalletModule, TdsModule, PricingModule, EscrowModule],
  controllers: [
    AdminUsersController,
    AdminKycController,
    AdminFinanceController,
    AdminPropertyController,
    AdminTransferController,
    AdminOwnerController,
    AdminDashboardController,
  ],
  providers: [
    AdminUsersService,
    AdminKycService,
    AdminFinanceService,
    AdminPropertyService,
    AdminTransferService,
    AdminWinnerService,
    AdminOwnerService,
    AdminDashboardService,
  ],
  exports: [AdminUsersService, AdminWinnerService],
})
export class AdminModule {}
