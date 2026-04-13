import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import redisConfig from './config/redis.config';
import jwtConfig from './config/jwt.config';
import s3Config from './config/s3.config';
import razorpayConfig from './config/razorpay.config';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { S3Module } from './s3/s3.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { KycModule } from './kyc/kyc.module';
import { GeofenceModule } from './geofence/geofence.module';
import { WalletModule } from './wallet/wallet.module';
import { PaymentsModule } from './payments/payments.module';
import { TdsModule } from './tds/tds.module';
import { AdminModule } from './admin/admin.module';
import { PlayerLivesModule } from './player-lives/player-lives.module';
import { GamesModule } from './games/games.module';
import { MatchmakingModule } from './matchmaking/matchmaking.module';
import { RankingsModule } from './rankings/rankings.module';
import { FairplayModule } from './fairplay/fairplay.module';
import { NotificationsModule } from './notifications/notifications.module';
import { TournamentsModule } from './tournaments/tournaments.module';
import { PropertyOwnerModule } from './property-owner/property-owner.module';
import { PricingModule } from './pricing/pricing.module';
import { EscrowModule } from './escrow/escrow.module';
import { ProgressionModule } from './progression/progression.module';
import { SchedulingModule } from './scheduling/scheduling.module';
import { TransparencyModule } from './transparency/transparency.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, redisConfig, jwtConfig, s3Config, razorpayConfig],
    }),
    PrismaModule,
    RedisModule,
    S3Module,
    AuthModule,
    UsersModule,
    KycModule,
    GeofenceModule,
    WalletModule,
    PaymentsModule,
    TdsModule,
    AdminModule,
    PlayerLivesModule,
    GamesModule,
    MatchmakingModule,
    RankingsModule,
    FairplayModule,
    NotificationsModule,
    TournamentsModule,
    PropertyOwnerModule,
    PricingModule,
    EscrowModule,
    ProgressionModule,
    SchedulingModule,
    TransparencyModule,
    EventEmitterModule.forRoot(),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
