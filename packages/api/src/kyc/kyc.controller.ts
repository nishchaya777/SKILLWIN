import { Controller, Get, Post, Delete, Param, Req, ParseUUIDPipe, BadRequestException } from '@nestjs/common';
import { FastifyRequest } from 'fastify';
import { KycService } from './kyc.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('kyc')
export class KycController {
  constructor(private readonly kycService: KycService) {}

  @Get('status')
  getStatus(@CurrentUser('userId') userId: string) {
    return this.kycService.getStatus(userId);
  }

  @Post('documents')
  async uploadDocument(@CurrentUser('userId') userId: string, @Req() req: FastifyRequest) {
    const data = await (req as any).file();
    if (!data) throw new BadRequestException('No file provided');

    const fields: Record<string, string> = {};
    // Extract fields from multipart
    for (const [key, field] of Object.entries(data.fields)) {
      if (field && typeof field === 'object' && 'value' in field) {
        fields[key] = (field as any).value;
      }
    }

    if (!fields.documentType) throw new BadRequestException('documentType is required');
    if (!fields.documentNumber) throw new BadRequestException('documentNumber is required');

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(data.mimetype)) {
      throw new BadRequestException('Only PDF, JPEG, PNG, and WebP files are allowed');
    }

    const buffer = await data.toBuffer();
    if (buffer.length > 5 * 1024 * 1024) {
      throw new BadRequestException('File size must be under 5MB');
    }

    return this.kycService.uploadDocument(
      userId,
      fields.documentType,
      fields.documentNumber,
      fields.nameOnDocument,
      buffer,
      data.mimetype,
      data.filename,
    );
  }

  @Get('documents')
  listDocuments(@CurrentUser('userId') userId: string) {
    return this.kycService.listDocuments(userId);
  }

  @Delete('documents/:id')
  deleteDocument(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.kycService.deleteDocument(userId, id);
  }
}
