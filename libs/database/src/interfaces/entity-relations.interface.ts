// Import enums from entity files to avoid path alias issues
import { NotificationStatus, NotificationType } from '../entities/notification.entity';
import { OrderStatus } from '../entities/order.entity';
import { UserRole, UserStatus } from '../entities/user.entity';

export interface IUser {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  status: UserStatus;
  phoneNumber?: string;
  dateOfBirth?: Date;
  gender?: string;
  bio?: string;
  profileImageUrl?: string;
  timezone?: string;
  preferredLanguage?: string;
  isEmailNotificationEnabled: boolean;
  isSmsNotificationEnabled: boolean;
  lastLoginAt?: Date;
  emailVerifiedAt?: Date;
  phoneVerifiedAt?: Date;
  resetPasswordToken?: string;
  resetPasswordExpiresAt?: Date;
  emailVerificationToken?: string;
  loginAttempts: number;
  lockedUntil?: Date;
  createdAt: Date;
  updatedAt: Date;
  refreshTokens: IRefreshToken[];
  orders: IOrder[];
  notifications: INotification[];
}

export interface IRefreshToken {
  id: string;
  token: string;
  userId: string;
  expiresAt: Date;
  isRevoked: boolean;
  deviceInfo?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
  revokedAt?: Date;
  user: IUser;
}

export interface IOrder {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  totalAmount: number;
  discountAmount: number;
  taxAmount: number;
  shippingAmount: number;
  currency: string;
  notes?: string;
  items?: Array<{
    name: string;
    quantity: number;
    price: number;
    sku?: string;
  }>;
  shippingAddress?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  billingAddress?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  paymentMethod?: string;
  paymentIntentId?: string;
  processedAt?: Date;
  shippedAt?: Date;
  deliveredAt?: Date;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  user: IUser;
}

export interface INotification {
  id: string;
  userId: string;
  type: NotificationType;
  status: NotificationStatus;
  title: string;
  message: string;
  subject?: string;
  recipient?: string;
  metadata?: Record<string, unknown>;
  templateId?: string;
  templateData?: Record<string, unknown>;
  retryCount: number;
  maxRetries: number;
  errorMessage?: string;
  scheduledFor?: Date;
  sentAt?: Date;
  deliveredAt?: Date;
  readAt?: Date;
  failedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  user: IUser;
}
