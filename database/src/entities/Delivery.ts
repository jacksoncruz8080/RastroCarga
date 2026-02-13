import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { User } from './User';
import { Vehicle } from './Vehicle';

export enum DeliveryStatus {
  PENDENTE = 'PENDENTE',
  EM_ROTA = 'EM_ROTA',
  CHEGOU = 'CHEGOU',
  ENTREGUE = 'ENTREGUE',
  CANCELADO = 'CANCELADO',
  DESVIO = 'DESVIO',
}

@Entity('deliveries')
@Index(['orgId'])
@Index(['shareToken'], { unique: true })
export class Delivery {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ nullable: true })
  orgId!: number;

  @Column({ nullable: true, name: 'vehicle_id' })
  vehicleId!: number;

  @ManyToOne(() => Vehicle, { nullable: true })
  @JoinColumn({ name: 'vehicle_id' })
  vehicle!: Vehicle;

  @Column({ nullable: true, name: 'driver_id' })
  driverId!: number;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'driver_id' })
  driver!: User;

  @Column({ nullable: true, name: 'origin_address' })
  originAddress!: string;

  @Column({ nullable: true, name: 'dest_address' })
  destAddress!: string;

  @Column({ nullable: true, name: 'dest_lat' })
  destLat!: number;

  @Column({ nullable: true, name: 'dest_lng' })
  destLng!: number;

  @Column({ default: 200, name: 'geofence_radius_m' })
  geofenceRadiusM!: number;

  @Column({ nullable: true, name: 'planned_polyline' })
  plannedPolyline!: string;

  @Column({ default: DeliveryStatus.PENDENTE })
  status!: DeliveryStatus;

  @Column({ nullable: true, name: 'share_token', unique: true })
  shareToken!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
