import {
  Controller,
  Get,
  Put,
  Query,
  Param,
  Body,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { AdminUsersService } from './admin-users.service';
import { AdminGetUsersDto } from './dto/admin-get-users.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RolesGuard } from '../common/guards/roles.guard';

@Controller('admin/users')
@UseGuards(RolesGuard)
@Roles('super_admin', 'admin')
export class AdminUsersController {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  @Get()
  getUsers(@Query() query: AdminGetUsersDto) {
    return this.adminUsersService.getUsers(query);
  }

  @Get(':id')
  getUserById(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminUsersService.getUserById(id);
  }

  @Put(':id/status')
  updateUserStatus(
    @CurrentUser('userId') adminId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
    @Req() req: FastifyRequest,
  ) {
    return this.adminUsersService.updateUserStatus(adminId, id, dto, req);
  }
}
