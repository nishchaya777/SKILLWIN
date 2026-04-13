import { Controller, Get, Query } from '@nestjs/common';
import { ProgressionService } from './progression.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('progression')
export class ProgressionController {
  constructor(private readonly progressionService: ProgressionService) {}

  @Get('me')
  getProgression(@CurrentUser('userId') userId: string) {
    return this.progressionService.getProgression(userId);
  }

  @Get('me/badges')
  getBadges(@CurrentUser('userId') userId: string) {
    return this.progressionService.getBadges(userId);
  }

  @Get('achievements')
  listAchievements() {
    return this.progressionService.listAchievements();
  }

  @Get('leaderboard')
  getXpLeaderboard(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.progressionService.getXpLeaderboard(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
    );
  }
}
