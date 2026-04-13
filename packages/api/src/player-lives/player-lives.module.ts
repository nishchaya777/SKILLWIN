import { Module } from '@nestjs/common';
import { PlayerLivesService } from './player-lives.service';
import { PlayerLivesController } from './player-lives.controller';

@Module({
  controllers: [PlayerLivesController],
  providers: [PlayerLivesService],
  exports: [PlayerLivesService],
})
export class PlayerLivesModule {}
