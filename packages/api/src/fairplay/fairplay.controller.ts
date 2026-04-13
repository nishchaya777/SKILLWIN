import { Controller, Get, Post, Param, Query, Body, ParseUUIDPipe } from '@nestjs/common';
import { FairplayService } from './fairplay.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('admin/fairplay')
export class FairplayController {
  constructor(private readonly fairplayService: FairplayService) {}

  @Get('flags')
  getFlags(
    @Query('status') status?: string,
    @Query('severity') severity?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.fairplayService.getAllFlags(
      status,
      severity,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  @Get('flags/user/:userId')
  getFlagsByUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.fairplayService.getFlagsByUser(
      userId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  @Post('flags/:flagId/review')
  reviewFlag(
    @Param('flagId', ParseUUIDPipe) flagId: string,
    @CurrentUser('userId') adminId: string,
    @Body() body: { resolution: string; actionTaken: string },
  ) {
    return this.fairplayService.reviewFlag(flagId, adminId, body.resolution, body.actionTaken);
  }
}
