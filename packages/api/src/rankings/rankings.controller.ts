import { Controller, Get, Param, Query, ParseUUIDPipe } from '@nestjs/common';
import { RankingsService } from './rankings.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { GameType } from '@skillwin/shared';

@Controller('rankings')
export class RankingsController {
  constructor(private readonly rankingsService: RankingsService) {}

  @Get('global/:gameType')
  getGlobalLeaderboard(
    @Param('gameType') gameType: GameType,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.rankingsService.getGlobalLeaderboard(
      gameType,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 50,
    );
  }

  @Get('me/:gameType')
  getMyRank(
    @CurrentUser('userId') userId: string,
    @Param('gameType') gameType: GameType,
  ) {
    return this.rankingsService.getPlayerRank(userId, gameType);
  }

  @Get('tournament/:id')
  getTournamentLeaderboard(
    @Param('id', ParseUUIDPipe) tournamentId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.rankingsService.getTournamentLeaderboard(
      tournamentId,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 50,
    );
  }
}
