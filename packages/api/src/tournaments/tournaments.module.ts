import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module';
import { MatchmakingModule } from '../matchmaking/matchmaking.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { TournamentsService } from './tournaments.service';
import { TournamentsController } from './tournaments.controller';
import { TournamentsGateway } from './tournaments.gateway';
import { BracketService } from './bracket.service';

@Module({
  imports: [GamesModule, MatchmakingModule, NotificationsModule],
  controllers: [TournamentsController],
  providers: [TournamentsService, TournamentsGateway, BracketService],
  exports: [TournamentsService],
})
export class TournamentsModule {}
