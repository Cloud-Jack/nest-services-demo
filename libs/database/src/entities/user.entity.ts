import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Notification } from './notification.entity';
import { Order } from './order.entity';
import { RefreshToken } from './refresh-token.entity';

// Define enums locally to avoid path alias issues with TypeORM CLI
export enum UserRole {
  ADMIN = 'admin',
  USER = 'user',
  MODERATOR = 'moderator',
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
  PENDING_VERIFICATION = 'pending_verification',
}

@Entity('users')
@Index(['email'], { unique: true })
@Index(['status'])
@Index(['role'])
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255, unique: true })
  @Index()
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 100 })
  firstName: string;

  @Column({ type: 'varchar', length: 100 })
  lastName: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role: UserRole;

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.ACTIVE,
  })
  status: UserStatus;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phoneNumber?: string;

  @Column({ type: 'date', nullable: true })
  dateOfBirth?: Date;

  @Column({ type: 'varchar', length: 10, nullable: true })
  gender?: string;

  @Column({ type: 'text', nullable: true })
  bio?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  profileImageUrl?: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  timezone?: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  preferredLanguage?: string;

  @Column({ type: 'boolean', default: true })
  isEmailNotificationEnabled: boolean;

  @Column({ type: 'boolean', default: true })
  isSmsNotificationEnabled: boolean;

  @Column({ type: 'timestamp', nullable: true })
  lastLoginAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  emailVerifiedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  phoneVerifiedAt?: Date;

  @Column({ type: 'varchar', length: 500, nullable: true })
  resetPasswordToken?: string;

  @Column({ type: 'timestamp', nullable: true })
  resetPasswordExpiresAt?: Date;

  @Column({ type: 'varchar', length: 500, nullable: true })
  emailVerificationToken?: string;

  @Column({ type: 'int', default: 0 })
  loginAttempts: number;

  @Column({ type: 'timestamp', nullable: true })
  lockedUntil?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relationships
  @OneToMany(() => RefreshToken, refreshToken => refreshToken.user, {
    cascade: true,
  })
  refreshTokens: RefreshToken[];

  @OneToMany(() => Order, order => order.user, {
    cascade: true,
  })
  orders: Order[];

  @OneToMany(() => Notification, notification => notification.user, {
    cascade: true,
  })
  notifications: Notification[];

  // Virtual properties
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  get isEmailVerified(): boolean {
    return this.emailVerifiedAt == null;
  }

  get isPhoneVerified(): boolean {
    return this.phoneVerifiedAt == null;
  }

  get isLocked(): boolean {
    return this.lockedUntil != null && this.lockedUntil > new Date();
  }

  get isActive(): boolean {
    return this.status === UserStatus.ACTIVE;
  }

  // Helper methods
  incrementLoginAttempts(): void {
    this.loginAttempts += 1;
  }

  resetLoginAttempts(): void {
    this.loginAttempts = 0;
    this.lockedUntil = undefined;
  }

  lockAccount(minutes: number = 30): void {
    this.lockedUntil = new Date(Date.now() + minutes * 60 * 1000);
  }

  updateLastLogin(): void {
    this.lastLoginAt = new Date();
  }

  verifyEmail(): void {
    this.emailVerifiedAt = new Date();
    this.emailVerificationToken = undefined;
  }

  verifyPhone(): void {
    this.phoneVerifiedAt = new Date();
  }

  setResetPasswordToken(token: string, expiresInMinutes: number = 60): void {
    this.resetPasswordToken = token;
    this.resetPasswordExpiresAt = new Date(
      Date.now() + expiresInMinutes * 60 * 1000,
    );
  }

  clearResetPasswordToken(): void {
    this.resetPasswordToken = undefined;
    this.resetPasswordExpiresAt = undefined;
  }
}
