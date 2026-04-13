import { Controller, Get, Put, Body, Param, Req, ParseUUIDPipe, BadRequestException } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getProfile(@CurrentUser('userId') userId: string) {
    return this.usersService.getProfile(userId);
  }

  @Put('me')
  updateProfile(@CurrentUser('userId') userId: string, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(userId, dto);
  }

  @Put('me/avatar')
  async uploadAvatar(@CurrentUser('userId') userId: string, @Req() req: FastifyRequest) {
    const file = await (req as any).file();
    if (!file) throw new BadRequestException('No file provided');

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, and WebP images are allowed');
    }

    const buffer = await file.toBuffer();
    if (buffer.length > 2 * 1024 * 1024) {
      throw new BadRequestException('File size must be under 2MB');
    }

    return this.usersService.uploadAvatar(userId, buffer, file.mimetype);
  }

  @Get('me/stats')
  getStats(@CurrentUser('userId') userId: string) {
    return this.usersService.getStats(userId);
  }

  @Get(':id/profile')
  getPublicProfile(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.getPublicProfile(id);
  }
}
