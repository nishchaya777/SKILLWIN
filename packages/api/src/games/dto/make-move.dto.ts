import { IsString, IsUUID, IsOptional, IsObject } from 'class-validator';

export class MakeMoveDto {
  @IsUUID()
  sessionId: string;

  @IsString()
  move: string; // SAN notation

  @IsOptional()
  @IsObject()
  clientMetadata?: Record<string, any>;
}
