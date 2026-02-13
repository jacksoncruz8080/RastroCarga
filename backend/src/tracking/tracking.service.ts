
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { LocationPing } from './entities/location-ping.entity';
import { Delivery } from '../delivery/entities/delivery.entity';
import { Alert } from './entities/alert.entity';
import { TrackingGateway } from './tracking.gateway';

@Injectable()
export class TrackingService {
  constructor(
    private readonly gateway: TrackingGateway,
    @InjectRepository(LocationPing) private pingRepo: Repository<LocationPing>,
    @InjectRepository(Delivery) private deliveryRepo: Repository<Delivery>,
    @InjectRepository(Alert) private alertRepo: Repository<Alert>,
  ) {}

  async processPing(pingData: any, orgId: number) {
    // 1. Save ping with PostGIS point
    const ping = await this.pingRepo.save({
      ...pingData,
      location: `POINT(${pingData.lng} ${pingData.lat})`,
    });

    // 2. Fetch active delivery
    const delivery = await this.deliveryRepo.findOne({
      where: { id: pingData.deliveryId, org_id: orgId },
    });

    if (!delivery) return;

    // 3. Geofencing check (using raw query for PostGIS distance)
    const geofenceResult = await this.pingRepo.query(`
      SELECT ST_Distance(
        ST_GeogFromText('POINT(${pingData.lng} ${pingData.lat})'),
        dest_location
      ) as distance
      FROM deliveries
      WHERE id = $1
    `, [delivery.id]);

    const distance = geofenceResult[0]?.distance;
    if (distance <= delivery.geofence_radius_m && delivery.status !== 'CHEGOU') {
      await this.deliveryRepo.update(delivery.id, { status: 'CHEGOU' });
      await this.createAlert(delivery.id, 'GEOFENCE', 'Veículo chegou ao destino.', orgId);
      this.gateway.notifyDeliveryEvent(orgId, { deliveryId: delivery.id, type: 'ARRIVED_GEOFENCE' });
    }

    // 4. Deviation Check (Stub for real polyline comparison)
    // In production, we'd use ST_Distance to the polyline geography
    const isDeviated = await this.checkRouteDeviation(pingData, delivery.planned_polyline);
    if (isDeviated) {
      await this.deliveryRepo.update(delivery.id, { status: 'DESVIO' });
      await this.createAlert(delivery.id, 'DESVIO', 'Veículo desviou da rota planejada.', orgId);
    }

    // 5. Broadcast real-time update
    this.gateway.broadcastLocation(orgId, {
      vehicleId: pingData.vehicleId,
      lat: pingData.lat,
      lng: pingData.lng,
      speed: pingData.speed,
      status: delivery.status,
    });
  }

  private async checkRouteDeviation(ping: any, polyline: string): Promise<boolean> {
    // Mock logic: randomly simulate deviation for demo or check threshold
    // Real implementation: ST_Distance(Point, LineString) > 1000m
    return false; 
  }

  private async createAlert(deliveryId: number, type: string, message: string, orgId: number) {
    await this.alertRepo.save({ delivery_id: deliveryId, type, message, org_id: orgId });
  }
}
