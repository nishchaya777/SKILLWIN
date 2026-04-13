import { Controller, Get, Post } from '@nestjs/common';
import { PlayerLivesService } from './player-lives.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('player-lives')
export class PlayerLivesController {
  constructor(private readonly playerLivesService: PlayerLivesService) {}

  @Get()
  getLives(@CurrentUser('userId') userId: string) {
    return this.playerLivesService.getLives(userId);
  }

  @Get('status')
  getLifeStatus(@CurrentUser('userId') userId: string) {
    return this.playerLivesService.getLifeStatus(userId);
  }

  @Post('purchase')
  purchaseExtraLife(@CurrentUser('userId') userId: string) {
    return this.playerLivesService.purchaseExtraLife(userId);
  }
}
