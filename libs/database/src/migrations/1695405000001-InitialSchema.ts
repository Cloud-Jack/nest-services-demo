import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1695405000001 implements MigrationInterface {
  name = 'InitialSchema1695405000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Enable UUID extension first
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    // Create enums first
    await queryRunner.query(`
      CREATE TYPE "user_role_enum" AS ENUM('admin', 'user', 'moderator')
    `);

    await queryRunner.query(`
      CREATE TYPE "user_status_enum" AS ENUM('active', 'inactive', 'suspended', 'pending_verification')
    `);

    await queryRunner.query(`
      CREATE TYPE "order_status_enum" AS ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')
    `);

    await queryRunner.query(`
      CREATE TYPE "notification_type_enum" AS ENUM('email', 'sms', 'push', 'in_app')
    `);

    await queryRunner.query(`
      CREATE TYPE "notification_status_enum" AS ENUM('pending', 'sent', 'delivered', 'failed', 'cancelled')
    `);

    await queryRunner.query(`
      CREATE TYPE "payment_status" AS ENUM('pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded', 'partially_refunded')
    `);

    await queryRunner.query(`
      CREATE TYPE "payment_method" AS ENUM('credit_card', 'debit_card', 'paypal', 'apple_pay', 'google_pay', 'bank_transfer')
    `);

    // Create users table
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" SERIAL NOT NULL,
        "email" character varying(255) NOT NULL,
        "password" character varying(255) NOT NULL,
        "firstName" character varying(100) NOT NULL,
        "lastName" character varying(100) NOT NULL,
        "role" "user_role_enum" NOT NULL DEFAULT 'user',
        "status" "user_status_enum" NOT NULL DEFAULT 'active',
        "phoneNumber" character varying(20),
        "dateOfBirth" date,
        "gender" character varying(10),
        "bio" text,
        "profileImageUrl" character varying(500),
        "timezone" character varying(100),
        "preferredLanguage" character varying(10),
        "isEmailNotificationEnabled" boolean NOT NULL DEFAULT true,
        "isSmsNotificationEnabled" boolean NOT NULL DEFAULT true,
        "lastLoginAt" TIMESTAMP,
        "emailVerifiedAt" TIMESTAMP,
        "phoneVerifiedAt" TIMESTAMP,
        "resetPasswordToken" character varying(500),
        "resetPasswordExpiresAt" TIMESTAMP,
        "emailVerificationToken" character varying(500),
        "loginAttempts" integer NOT NULL DEFAULT '0',
        "lockedUntil" TIMESTAMP,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
      )
    `);

    // Create indexes for users
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_users_status" ON "users" ("status")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_users_role" ON "users" ("role")
    `);

    // Create refresh_tokens table
    await queryRunner.query(`
      CREATE TABLE "refresh_tokens" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "token" character varying(500) NOT NULL,
        "userId" integer NOT NULL,
        "expiresAt" TIMESTAMP NOT NULL,
        "isRevoked" boolean NOT NULL DEFAULT false,
        "deviceInfo" character varying(255),
        "ipAddress" character varying(45),
        "userAgent" character varying(500),
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "revokedAt" TIMESTAMP,
        CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id")
      )
    `);

    // Create indexes for refresh_tokens
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_refresh_tokens_token" ON "refresh_tokens" ("token")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_refresh_tokens_userId" ON "refresh_tokens" ("userId")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_refresh_tokens_expiresAt" ON "refresh_tokens" ("expiresAt")
    `);

    // Create orders table
    await queryRunner.query(`
      CREATE TABLE "orders" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "orderNumber" character varying(50) NOT NULL,
        "userId" integer NOT NULL,
        "status" "order_status_enum" NOT NULL DEFAULT 'pending',
        "totalAmount" decimal(10,2) NOT NULL,
        "discountAmount" decimal(10,2) NOT NULL DEFAULT '0',
        "taxAmount" decimal(10,2) NOT NULL DEFAULT '0',
        "shippingAmount" decimal(10,2) NOT NULL DEFAULT '0',
        "currency" character varying(3) NOT NULL DEFAULT 'USD',
        "notes" text,
        "items" json,
        "shippingAddress" json,
        "billingAddress" json,
        "paymentMethod" character varying(100),
        "paymentIntentId" character varying(255),
        "processedAt" TIMESTAMP,
        "shippedAt" TIMESTAMP,
        "deliveredAt" TIMESTAMP,
        "cancelledAt" TIMESTAMP,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id")
      )
    `);

    // Create indexes for orders
    await queryRunner.query(`
      CREATE UNIQUE INDEX "IDX_orders_orderNumber" ON "orders" ("orderNumber")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_orders_userId" ON "orders" ("userId")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_orders_status" ON "orders" ("status")
    `);

    // Create notifications table
    await queryRunner.query(`
      CREATE TABLE "notifications" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" integer NOT NULL,
        "type" "notification_type_enum" NOT NULL DEFAULT 'email',
        "status" "notification_status_enum" NOT NULL DEFAULT 'pending',
        "title" character varying(255) NOT NULL,
        "message" text NOT NULL,
        "subject" character varying(255),
        "recipient" character varying(255),
        "metadata" json,
        "templateId" character varying(255),
        "templateData" json,
        "retryCount" integer NOT NULL DEFAULT '0',
        "maxRetries" integer NOT NULL DEFAULT '3',
        "errorMessage" text,
        "scheduledFor" TIMESTAMP,
        "sentAt" TIMESTAMP,
        "deliveredAt" TIMESTAMP,
        "readAt" TIMESTAMP,
        "failedAt" TIMESTAMP,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id")
      )
    `);

    // Create indexes for notifications
    await queryRunner.query(`
      CREATE INDEX "IDX_notifications_userId" ON "notifications" ("userId")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_notifications_type" ON "notifications" ("type")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_notifications_status" ON "notifications" ("status")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_notifications_scheduledFor" ON "notifications" ("scheduledFor")
    `);

    // Create payments table
    await queryRunner.query(`
      CREATE TABLE "payments" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "paymentIntentId" character varying(100) NOT NULL,
        "orderId" uuid NOT NULL,
        "userId" integer NOT NULL,
        "amount" numeric(10,2) NOT NULL,
        "currency" character varying(3) NOT NULL DEFAULT 'USD',
        "status" "payment_status" NOT NULL DEFAULT 'pending',
        "paymentMethod" "payment_method" NOT NULL,
        "transactionId" character varying(100),
        "gatewayPaymentId" character varying(100),
        "gatewayResponse" text,
        "errorCode" character varying(10),
        "errorMessage" text,
        "refundedAmount" numeric(10,2) NOT NULL DEFAULT 0,
        "metadata" json,
        "processedAt" TIMESTAMP,
        "completedAt" TIMESTAMP,
        "failedAt" TIMESTAMP,
        "cancelledAt" TIMESTAMP,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_payments" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_payments_paymentIntentId" UNIQUE ("paymentIntentId")
      )
    `);

    // Create indexes for payments
    await queryRunner.query(`
      CREATE INDEX "IDX_payments_orderId" ON "payments" ("orderId")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_payments_userId" ON "payments" ("userId")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_payments_status" ON "payments" ("status")
    `);

    // Create foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_refresh_tokens_userId" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "orders" ADD CONSTRAINT "FK_orders_userId" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "notifications" ADD CONSTRAINT "FK_notifications_userId" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "payments" ADD CONSTRAINT "FK_payments_userId" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE "payments" ADD CONSTRAINT "FK_payments_orderId" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "payments" DROP CONSTRAINT "FK_payments_orderId"
    `);

    await queryRunner.query(`
      ALTER TABLE "payments" DROP CONSTRAINT "FK_payments_userId"
    `);

    await queryRunner.query(`
      ALTER TABLE "notifications" DROP CONSTRAINT "FK_notifications_userId"
    `);

    await queryRunner.query(`
      ALTER TABLE "orders" DROP CONSTRAINT "FK_orders_userId"
    `);

    await queryRunner.query(`
      ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_refresh_tokens_userId"
    `);

    // Drop indexes
    await queryRunner.query(`DROP INDEX "IDX_payments_status"`);
    await queryRunner.query(`DROP INDEX "IDX_payments_userId"`);
    await queryRunner.query(`DROP INDEX "IDX_payments_orderId"`);

    await queryRunner.query(`DROP INDEX "IDX_notifications_scheduledFor"`);
    await queryRunner.query(`DROP INDEX "IDX_notifications_status"`);
    await queryRunner.query(`DROP INDEX "IDX_notifications_type"`);
    await queryRunner.query(`DROP INDEX "IDX_notifications_userId"`);

    await queryRunner.query(`DROP INDEX "IDX_orders_status"`);
    await queryRunner.query(`DROP INDEX "IDX_orders_userId"`);
    await queryRunner.query(`DROP INDEX "IDX_orders_orderNumber"`);

    await queryRunner.query(`DROP INDEX "IDX_refresh_tokens_expiresAt"`);
    await queryRunner.query(`DROP INDEX "IDX_refresh_tokens_userId"`);
    await queryRunner.query(`DROP INDEX "IDX_refresh_tokens_token"`);

    await queryRunner.query(`DROP INDEX "IDX_users_role"`);
    await queryRunner.query(`DROP INDEX "IDX_users_status"`);
    await queryRunner.query(`DROP INDEX "IDX_97672ac88f789774dd47f7c8be"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE "payments"`);
    await queryRunner.query(`DROP TABLE "notifications"`);
    await queryRunner.query(`DROP TABLE "orders"`);
    await queryRunner.query(`DROP TABLE "refresh_tokens"`);
    await queryRunner.query(`DROP TABLE "users"`);

    // Drop enums
    await queryRunner.query(`DROP TYPE "payment_method"`);
    await queryRunner.query(`DROP TYPE "payment_status"`);
    await queryRunner.query(`DROP TYPE "notification_status_enum"`);
    await queryRunner.query(`DROP TYPE "notification_type_enum"`);
    await queryRunner.query(`DROP TYPE "order_status_enum"`);
    await queryRunner.query(`DROP TYPE "user_status_enum"`);
    await queryRunner.query(`DROP TYPE "user_role_enum"`);
  }
}
