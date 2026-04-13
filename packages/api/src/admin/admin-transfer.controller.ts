import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { AdminTransferService } from './admin-transfer.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';

@Controller('admin/transfers')
@UseGuards(RolesGuard)
@Roles('super_admin', 'admin')
export class AdminTransferController {
  constructor(
    private readonly adminTransferService: AdminTransferService,
  ) {}

  @Get()
  listTransfers(
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminTransferService.listTransfers({
      status,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get(':id')
  getTransfer(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminTransferService.getTransfer(id);
  }

  @Post(':id/update-status')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: string,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.adminTransferService.updateStatus(id, status, adminId);
  }

  @Post(':id/dispute')
  disputeTransfer(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.adminTransferService.disputeTransfer(id, reason, adminId);
  }
}
