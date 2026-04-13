import { Controller, Get, Param, Query, ParseUUIDPipe } from '@nestjs/common';
import { GamesService } from './games.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { PaginationDto } from '../common/dto/pagination.dto';

@Controller('games')
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Get()
  getHistory(
    @CurrentUser('userId') userId: string,
    @Query() query: PaginationDto,
  ) {
    return this.gamesService.getSessionHistory(userId, query);
  }

  @Get(':id')
  getSession(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.gamesService.getSessionById(id);
  }

  @Get(':id/moves')
  getMoves(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.gamesService.getSessionMoves(id);
  }
}
