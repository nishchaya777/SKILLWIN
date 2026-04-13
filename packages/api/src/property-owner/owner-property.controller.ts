import {
  Controller,
  Post,
  Get,
  Put,
  Param,
  Body,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { OwnerPropertyService } from './owner-property.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { Public } from '../common/decorators/public.decorator';
import { OwnerJwtGuard } from './owner-jwt.guard';
import { CurrentOwner } from './decorators/current-owner.decorator';

@Public() // Skip global JwtAuthGuard for all owner endpoints
@UseGuards(OwnerJwtGuard) // Apply owner JWT auth to all routes
@Controller('owner')
export class OwnerPropertyController {
  constructor(private readonly ownerPropertyService: OwnerPropertyService) {}

  @Post('properties')
  createProperty(
    @CurrentOwner('ownerId') ownerId: string,
    @Body() dto: CreatePropertyDto,
  ) {
    return this.ownerPropertyService.createProperty(ownerId, dto);
  }

  @Get('properties')
  listProperties(@CurrentOwner('ownerId') ownerId: string) {
    return this.ownerPropertyService.listProperties(ownerId);
  }

  @Get('properties/:id')
  getProperty(
    @CurrentOwner('ownerId') ownerId: string,
    @Param('id', ParseUUIDPipe) propertyId: string,
  ) {
    return this.ownerPropertyService.getProperty(ownerId, propertyId);
  }

  @Put('properties/:id')
  updateProperty(
    @CurrentOwner('ownerId') ownerId: string,
    @Param('id', ParseUUIDPipe) propertyId: string,
    @Body() dto: UpdatePropertyDto,
  ) {
    return this.ownerPropertyService.updateProperty(ownerId, propertyId, dto);
  }

  @Post('properties/:id/submit')
  submitForVerification(
    @CurrentOwner('ownerId') ownerId: string,
    @Param('id', ParseUUIDPipe) propertyId: string,
  ) {
    return this.ownerPropertyService.submitForVerification(ownerId, propertyId);
  }

  @Post('properties/:id/documents')
  uploadDocuments(
    @CurrentOwner('ownerId') ownerId: string,
    @Param('id', ParseUUIDPipe) propertyId: string,
    @Body() dto: { documents: Array<{ documentType: string; documentUrl: string; fileName?: string; fileSizeBytes?: number }> },
  ) {
    return this.ownerPropertyService.uploadDocuments(ownerId, propertyId, dto);
  }

  @Get('properties/:id/escrow')
  getEscrowStatus(
    @CurrentOwner('ownerId') ownerId: string,
    @Param('id', ParseUUIDPipe) propertyId: string,
  ) {
    return this.ownerPropertyService.getEscrowStatus(ownerId, propertyId);
  }

  @Post('properties/:id/escrow/sign')
  signEscrow(
    @CurrentOwner('ownerId') ownerId: string,
    @Param('id', ParseUUIDPipe) propertyId: string,
  ) {
    return this.ownerPropertyService.signEscrow(ownerId, propertyId);
  }

  @Get('payouts')
  listPayouts(@CurrentOwner('ownerId') ownerId: string) {
    return this.ownerPropertyService.listPayouts(ownerId);
  }
}
