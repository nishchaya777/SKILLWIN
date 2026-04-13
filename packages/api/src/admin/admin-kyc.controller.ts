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
import { AdminKycService } from './admin-kyc.service';
import { PaginationDto } from '../common/dto/pagination.dto';
import { RejectKycDto } from './dto/reject-kyc.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RolesGuard } from '../common/guards/roles.guard';

@Controller('admin/kyc')
@UseGuards(RolesGuard)
@Roles('super_admin', 'admin', 'kyc_reviewer')
export class AdminKycController {
  constructor(private readonly adminKycService: AdminKycService) {}

  @Get('pending')
  getPendingKyc(@Query() query: PaginationDto) {
    return this.adminKycService.getPendingKyc(query);
  }

  @Put(':id/approve')
  approveDocument(
    @CurrentUser('userId') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: FastifyRequest,
  ) {
    return this.adminKycService.approveDocument(adminId, id, req);
  }

  @Put(':id/reject')
  rejectDocument(
    @CurrentUser('userId') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectKycDto,
    @Req() req: FastifyRequest,
  ) {
    return this.adminKycService.rejectDocument(adminId, id, dto.reason, req);
  }

  @Get(':id/view')
  getDocumentSignedUrl(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminKycService.getDocumentSignedUrl(id);
  }
}
