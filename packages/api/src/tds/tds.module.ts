import { Module } from '@nestjs/common';
import { TdsService } from './tds.service';

@Module({
  providers: [TdsService],
  exports: [TdsService],
})
export class TdsModule {}
