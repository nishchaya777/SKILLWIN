import { Controller, Get, Post, Param, Query, ParseUUIDPipe } from '@nestjs/common';
import { TournamentsService } from './tournaments.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('tournaments')
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @Get()
  listTournaments(
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.tournamentsService.listTournaments(
      status,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }

  @Get('my/entries')
  getMyEntries(@CurrentUser('userId') userId: string) {
    return this.tournamentsService.getMyEntries(userId);
  }

  @Get(':id')
  getTournament(@Param('id', ParseUUIDPipe) id: string) {
    return this.tournamentsService.getTournamentById(id);
  }

  @Post(':id/join')
  joinTournament(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.tournamentsService.joinTournament(id, userId);
  }

  @Post(':id/leave')
  leaveTournament(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') userId: string,
  ) {
    return this.tournamentsService.leaveTournament(id, userId);
  }

  @Get(':id/leaderboard')
  getTournamentLeaderboard(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.tournamentsService.getTournamentById(id);
  }
}
