import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { TrackingSession } from './TrackingSession';

@Entity('location_pings')
@Index(['sessionId', 'createdAt'])
export class LocationPing {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ nullable: true, name: 'session_id' })
  sessionId!: number;

  @ManyToOne(() => TrackingSession, { nullable: true })
  @JoinColumn({ name: 'session_id' })
  session!: TrackingSession;

  @Column({ name: 'lat' })
  lat!: number;

  @Column({ name: 'lng' })
  lng!: number;

  @Column({ nullable: true })
  speed!: number;

  @Column({ nullable: true })
  accuracy!: number;

  @Column({ nullable: true })
  heading!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
