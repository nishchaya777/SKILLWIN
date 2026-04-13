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
import { AdminOwnerService } from './admin-owner.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';

@Controller('admin/owners')
@UseGuards(RolesGuard)
@Roles('super_admin', 'admin')
export class AdminOwnerController {
  constructor(private readonly adminOwnerService: AdminOwnerService) {}

  @Get()
  listOwners(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminOwnerService.listOwners(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  @Get(':id')
  getOwner(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminOwnerService.getOwner(id);
  }

  @Post(':id/kyc/verify')
  verifyKyc(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.adminOwnerService.verifyOwnerKyc(id, adminId);
  }

  @Post(':id/kyc/reject')
  rejectKyc(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.adminOwnerService.rejectOwnerKyc(id, reason, adminId);
  }

  @Post(':id/deactivate')
  deactivateOwner(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.adminOwnerService.deactivateOwner(id, adminId);
  }
}
