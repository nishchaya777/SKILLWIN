import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PropertyOwnerController } from './property-owner.controller';
import { PropertyOwnerService } from './property-owner.service';
import { OwnerPropertyController } from './owner-property.controller';
import { OwnerPropertyService } from './owner-property.service';
import { OwnerJwtStrategy } from './owner-jwt.strategy';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('jwt.secret'),
        signOptions: { expiresIn: '15m' },
      }),
    }),
  ],
  controllers: [PropertyOwnerController, OwnerPropertyController],
  providers: [PropertyOwnerService, OwnerPropertyService, OwnerJwtStrategy],
  exports: [PropertyOwnerService, OwnerPropertyService],
})
export class PropertyOwnerModule {}
