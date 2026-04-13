import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { GeofenceService } from '../../geofence/geofence.service';

@Injectable()
export class GeofenceGuard implements CanActivate {
  constructor(private geofenceService: GeofenceService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.userId;
    if (!userId) return true;

    try {
      await this.geofenceService.checkUserState(userId);
      return true;
    } catch {
      throw new ForbiddenException('Service not available in your state');
    }
  }
}
