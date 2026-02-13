import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { Delivery } from './Delivery';
import { Vehicle } from './Vehicle';
import { User } from './User';

@Entity('tracking_sessions')
@Index(['deliveryId'])
export class TrackingSession {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ nullable: true, name: 'delivery_id' })
  deliveryId!: number;

  @ManyToOne(() => Delivery, { nullable: true })
  @JoinColumn({ name: 'delivery_id' })
  delivery!: Delivery;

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

  @CreateDateColumn({ name: 'started_at' })
  startedAt!: Date;

  @Column({ nullable: true, name: 'ended_at' })
  endedAt!: Date;

  @Column({ default: 'ACTIVE' })
  status!: string;
}
