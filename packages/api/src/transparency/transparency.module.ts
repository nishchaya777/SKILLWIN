import { Module } from '@nestjs/common';
import { TransparencyService } from './transparency.service';
import { TransparencyController } from './transparency.controller';

@Module({
  controllers: [TransparencyController],
  providers: [TransparencyService],
})
export class TransparencyModule {}
