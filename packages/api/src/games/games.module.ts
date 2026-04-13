import { Module } from '@nestjs/common';
import { PlayerLivesModule } from '../player-lives/player-lives.module';
import { ProgressionModule } from '../progression/progression.module';
import { GamesService } from './games.service';
import { GamesController } from './games.controller';
import { GamesGateway } from './games.gateway';
import { ChessEngineService } from './engines/chess-engine.service';
import { GameTimerService } from './game-timer.service';
import { GameSchedulerService } from './game-scheduler.service';

@Module({
  imports: [PlayerLivesModule, ProgressionModule],
  controllers: [GamesController],
  providers: [GamesService, GamesGateway, ChessEngineService, GameTimerService, GameSchedulerService],
  exports: [GamesService],
})
export class GamesModule {}
