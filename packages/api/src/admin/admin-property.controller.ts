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
import { AdminPropertyService } from './admin-property.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';

@Controller('admin/properties')
@UseGuards(RolesGuard)
@Roles('super_admin', 'admin')
export class AdminPropertyController {
  constructor(private readonly adminPropertyService: AdminPropertyService) {}

  @Get()
  listProperties(
    @Query('status') status?: string,
    @Query('city') city?: string,
    @Query('ownerId') ownerId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.adminPropertyService.listProperties({
      status,
      city,
      ownerId,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
    });
  }

  @Get('duplicates')
  checkDuplicates() {
    return this.adminPropertyService.findDuplicateProperties();
  }

  @Get(':id')
  getProperty(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminPropertyService.getPropertyDetail(id);
  }

  @Post(':id/verify')
  verifyProperty(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.adminPropertyService.verifyProperty(id, adminId);
  }

  @Post(':id/reject')
  rejectProperty(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('reason') reason: string,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.adminPropertyService.rejectProperty(id, reason, adminId);
  }

  @Get(':id/documents')
  getDocuments(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminPropertyService.getPropertyDocuments(id);
  }

  @Post(':id/documents/:docId/verify')
  verifyDocument(
    @Param('id', ParseUUIDPipe) propertyId: string,
    @Param('docId', ParseUUIDPipe) docId: string,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.adminPropertyService.verifyDocument(docId, adminId);
  }

  @Post(':id/documents/:docId/reject')
  rejectDocument(
    @Param('id', ParseUUIDPipe) propertyId: string,
    @Param('docId', ParseUUIDPipe) docId: string,
    @Body('reason') reason: string,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.adminPropertyService.rejectDocument(docId, reason, adminId);
  }

  @Post(':id/create-tournament')
  createTournament(
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    dto: {
      name: string;
      maxParticipants: number;
      registrationStart: string;
      registrationEnd: string;
      startDate: string;
      endDate: string;
    },
    @CurrentUser('userId') adminId: string,
  ) {
    return this.adminPropertyService.createTournamentFromProperty(
      id,
      dto,
      adminId,
    );
  }
}
