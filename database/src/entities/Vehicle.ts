import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { User } from './User';

export enum VehicleStatus {
  IDLE = 'IDLE',
  EM_ROTA = 'EM_ROTA',
  OFFLINE = 'OFFLINE',
}

@Entity('vehicles')
@Index(['orgId'])
export class Vehicle {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ nullable: true })
  orgId!: number;

  @Column({ length: 20 })
  plate!: string;

  @Column({ nullable: true, length: 100 })
  model!: string;

  @Column({ nullable: true, length: 10 })
  pairingCode!: string;

  @Column({ nullable: true, name: 'paired_device_id' })
  pairedDeviceId!: string;

  @Column({ nullable: true, name: 'last_ping_at' })
  lastPingAt!: Date;

  @Column({ nullable: true, name: 'last_lat' })
  lastLat!: number;

  @Column({ nullable: true, name: 'last_lng' })
  lastLng!: number;

  @Column({ default: VehicleStatus.IDLE })
  status!: VehicleStatus;
}
