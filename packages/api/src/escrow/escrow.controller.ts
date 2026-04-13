import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { EscrowService } from './escrow.service';
import { CreateEscrowDto } from './dto/create-escrow.dto';
import { DisputeEscrowDto } from './dto/dispute-escrow.dto';
import { ListEscrowDto } from './dto/list-escrow.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RolesGuard } from '../common/guards/roles.guard';

@Controller('escrow')
@UseGuards(RolesGuard)
@Roles('super_admin', 'admin')
export class EscrowController {
  constructor(private readonly escrowService: EscrowService) {}

  @Get('agreements')
  listAgreements(@Query() query: ListEscrowDto) {
    return this.escrowService.listAgreements(query);
  }

  @Get('agreements/:id')
  getAgreement(@Param('id', ParseUUIDPipe) id: string) {
    return this.escrowService.getAgreement(id);
  }

  @Post('agreements')
  createAgreement(@Body() dto: CreateEscrowDto) {
    return this.escrowService.createEscrowAgreement(dto);
  }

  @Post('agreements/:id/activate')
  activateEscrow(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.escrowService.activateEscrow(id, adminId);
  }

  @Post('agreements/:id/release')
  releaseEscrow(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.escrowService.releaseEscrow(id, adminId);
  }

  @Post('agreements/:id/dispute')
  disputeEscrow(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DisputeEscrowDto,
  ) {
    return this.escrowService.disputeEscrow(id, dto.reason);
  }
}
