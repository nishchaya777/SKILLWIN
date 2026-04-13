import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module';
import { PlayerLivesModule } from '../player-lives/player-lives.module';
import { MatchmakingService } from './matchmaking.service';
import { MatchmakingGateway } from './matchmaking.gateway';

@Module({
  imports: [GamesModule, PlayerLivesModule],
  providers: [MatchmakingService, MatchmakingGateway],
  exports: [MatchmakingService],
})
export class MatchmakingModule {}
