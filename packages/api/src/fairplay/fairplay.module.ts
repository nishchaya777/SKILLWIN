import { Module } from '@nestjs/common';
import { CheatDetectionService } from './cheat-detection.service';
import { FairplayService } from './fairplay.service';
import { FairplayController } from './fairplay.controller';

@Module({
  controllers: [FairplayController],
  providers: [CheatDetectionService, FairplayService],
  exports: [FairplayService],
})
export class FairplayModule {}
