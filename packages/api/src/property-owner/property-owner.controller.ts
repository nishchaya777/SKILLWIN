import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PropertyOwnerService } from './property-owner.service';
import { RegisterOwnerDto } from './dto/register-owner.dto';
import { LoginOwnerDto } from './dto/login-owner.dto';
import { UpdateOwnerProfileDto } from './dto/update-owner-profile.dto';
import { Public } from '../common/decorators/public.decorator';
import { OwnerJwtGuard } from './owner-jwt.guard';
import { CurrentOwner } from './decorators/current-owner.decorator';

@Public() // Skip global JwtAuthGuard for all owner endpoints
@Controller('owner')
export class PropertyOwnerController {
  constructor(private readonly propertyOwnerService: PropertyOwnerService) {}

  @Post('register')
  register(@Body() dto: RegisterOwnerDto) {
    return this.propertyOwnerService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginOwnerDto) {
    return this.propertyOwnerService.login(dto);
  }

  @UseGuards(OwnerJwtGuard)
  @Get('profile')
  getProfile(@CurrentOwner('ownerId') ownerId: string) {
    return this.propertyOwnerService.getProfile(ownerId);
  }

  @UseGuards(OwnerJwtGuard)
  @Put('profile')
  updateProfile(
    @CurrentOwner('ownerId') ownerId: string,
    @Body() dto: UpdateOwnerProfileDto,
  ) {
    return this.propertyOwnerService.updateProfile(ownerId, dto);
  }

  @UseGuards(OwnerJwtGuard)
  @Post('kyc')
  uploadKyc(
    @CurrentOwner('ownerId') ownerId: string,
    @Body() dto: { documentType: string; documentUrl: string },
  ) {
    return this.propertyOwnerService.uploadKyc(ownerId, dto);
  }

  @UseGuards(OwnerJwtGuard)
  @Get('kyc')
  getKycStatus(@CurrentOwner('ownerId') ownerId: string) {
    return this.propertyOwnerService.getKycStatus(ownerId);
  }
}
