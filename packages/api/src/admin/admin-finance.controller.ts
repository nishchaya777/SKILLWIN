import {
  Controller,
  Get,
  Put,
  Query,
  Param,
  Body,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { AdminFinanceService } from './admin-finance.service';
import { AdminGetTransactionsDto } from './dto/admin-get-transactions.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RolesGuard } from '../common/guards/roles.guard';

@Controller('admin/finance')
@UseGuards(RolesGuard)
@Roles('super_admin', 'admin')
export class AdminFinanceController {
  constructor(private readonly adminFinanceService: AdminFinanceService) {}

  @Get('summary')
  getFinancialSummary() {
    return this.adminFinanceService.getFinancialSummary();
  }

  @Get('transactions')
  getTransactions(@Query() query: AdminGetTransactionsDto) {
    return this.adminFinanceService.getTransactions(query);
  }

  @Get('withdrawals')
  getPendingWithdrawals(@Query() query: PaginationDto) {
    return this.adminFinanceService.getPendingWithdrawals(query);
  }

  @Put('withdrawals/:id/approve')
  approveWithdrawal(
    @CurrentUser('userId') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: FastifyRequest,
  ) {
    return this.adminFinanceService.approveWithdrawal(adminId, id, req);
  }

  @Put('withdrawals/:id/reject')
  rejectWithdrawal(
    @CurrentUser('userId') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
    @Req() req: FastifyRequest,
  ) {
    return this.adminFinanceService.rejectWithdrawal(adminId, id, reason, req);
  }
}
