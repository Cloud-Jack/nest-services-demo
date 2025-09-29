import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import type { IUser } from '../interfaces/entity-relations.interface';
import { User } from './user.entity';

// Define enum locally to avoid path alias issues with TypeORM CLI
export enum OrderStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

@Entity('orders')
@Index(['userId'])
@Index(['status'])
@Index(['orderNumber'], { unique: true })
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  orderNumber: string;

  @Column({ type: 'int' })
  userId: number;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  discountAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  taxAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  shippingAmount: number;

  @Column({ type: 'varchar', length: 3, default: 'USD' })
  currency: string;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column({ type: 'json', nullable: true })
  items?: Array<{
    name: string;
    quantity: number;
    price: number;
    sku?: string;
  }>;

  @Column({ type: 'json', nullable: true })
  shippingAddress?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };

  @Column({ type: 'json', nullable: true })
  billingAddress?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };

  @Column({ type: 'varchar', length: 100, nullable: true })
  paymentMethod?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  paymentIntentId?: string;

  @Column({ type: 'timestamp', nullable: true })
  processedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  shippedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  deliveredAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  cancelledAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => User, 'orders', {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user: IUser;

  // Virtual properties
  get finalAmount(): number {
    return (
      this.totalAmount -
      this.discountAmount +
      this.taxAmount +
      this.shippingAmount
    );
  }

  get isPaid(): boolean {
    return Boolean(this.paymentIntentId);
  }

  get isProcessable(): boolean {
    return this.status === OrderStatus.PENDING && this.isPaid;
  }

  get isCancellable(): boolean {
    return [OrderStatus.PENDING, OrderStatus.PROCESSING].includes(this.status);
  }

  // Helper methods
  markAsProcessed(): void {
    this.status = OrderStatus.PROCESSING;
    this.processedAt = new Date();
  }

  markAsShipped(): void {
    this.status = OrderStatus.SHIPPED;
    this.shippedAt = new Date();
  }

  markAsDelivered(): void {
    this.status = OrderStatus.DELIVERED;
    this.deliveredAt = new Date();
  }

  cancel(): void {
    this.status = OrderStatus.CANCELLED;
    this.cancelledAt = new Date();
  }

  addItem(name: string, quantity: number, price: number, sku?: string): void {
    if (!this.items) {
      this.items = [];
    }
    this.items.push({ name, quantity, price, sku });
  }

  calculateTotals(): void {
    if (!this.items || this.items.length === 0) {
      this.totalAmount = 0;
      return;
    }

    this.totalAmount = this.items.reduce(
      (total, item) => total + item.quantity * item.price,
      0,
    );
  }
}
