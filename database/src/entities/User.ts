import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany, JoinColumn, Index } from 'typeorm';

export enum UserRole {
  ADMIN_GLOBAL = 'ADMIN_GLOBAL',
  GESTOR = 'GESTOR',
  MOTORISTA = 'MOTORISTA',
  CLIENTE = 'CLIENTE',
}

@Entity('users')
@Index(['email'], { unique: true })
@Index(['orgId'])
export class User {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ nullable: true })
  orgId!: number;

  @Column({ unique: true })
  email!: string;

  @Column({ name: 'password_hash' })
  passwordHash!: string;

  @Column({ type: 'varchar', default: UserRole.CLIENTE })
  role!: UserRole;

  @Column()
  name!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
