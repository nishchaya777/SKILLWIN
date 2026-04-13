import {
  Controller,
  Get,
  Param,
  Query,
  ParseUUIDPipe,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { TransparencyService } from './transparency.service';

@Controller()
@Public()
export class TransparencyController {
  constructor(private readonly transparencyService: TransparencyService) {}

  @Get('properties/:id/public')
  getPublicPropertyDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.transparencyService.getPublicPropertyDetail(id);
  }

  @Get('winners/recent')
  getRecentWinners(
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.transparencyService.getRecentWinners(Math.min(limit, 50));
  }

  @Get('tournaments/:id/transparency')
  getTournamentTransparency(@Param('id', ParseUUIDPipe) id: string) {
    return this.transparencyService.getTournamentTransparency(id);
  }
}
