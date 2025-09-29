import { QUEUES } from '@app/messaging';

/**
 * Queue configuration for Payment Service
 * These queues handle order-related events that trigger payment operations
 */
export const PAYMENT_QUEUE_CONFIGS = {
  // Critical: Order created - must process payments quickly
  [QUEUES.PAYMENT_ORDER_CREATED]: {
    durable: true,
    maxLength: 50000, // High volume expected during peak times
    messageTtl: 3600000, // 1 hour - time-sensitive for customer experience
    arguments: {
      'x-message-ttl': 3600000,
      'x-max-length': 50000,
      'x-max-length-bytes': 10485760, // 10MB - high volume queue
      'x-overflow': 'reject-publish', // Never lose order creation events
      'x-dead-letter-exchange': 'dlx.payment',
      'x-dead-letter-routing-key': 'order.created.failed',
      'x-max-retries': 2, // Quick retry for real-time processing
    }
  },

  // Medium-priority: Order cancelled - cancel pending payments
  [QUEUES.PAYMENT_ORDER_CANCELLED]: {
    durable: true,
    maxLength: 5000, // Lower volume than creation
    messageTtl: 21600000, // 6 hours - not as time-critical
    arguments: {
      'x-message-ttl': 21600000,
      'x-max-length': 5000,
      'x-max-length-bytes': 2097152, // 2MB
      'x-overflow': 'drop-head', // OK to drop old cancellations
      'x-dead-letter-exchange': 'dlx.payment',
      'x-dead-letter-routing-key': 'order.cancelled.failed',
      'x-max-retries': 3,
    }
  },

  // Note: Add more queues here as needed for future order events
  // Example: PAYMENT_ORDER_UPDATED, PAYMENT_ORDER_SHIPPED, etc.
  // These can be added when the corresponding QUEUES constants are defined
} as const;

/**
 * Get queue configuration for Payment Service
 */
export function getPaymentQueueConfig(queueName: string) {
  const config = PAYMENT_QUEUE_CONFIGS[queueName as keyof typeof PAYMENT_QUEUE_CONFIGS];

  if (!config) {
    // Default configuration for unknown queues
    return {
      durable: true,
      maxLength: 5000,
      messageTtl: 3600000, // 1 hour
      arguments: {
        'x-message-ttl': 3600000,
        'x-max-length': 5000,
        'x-overflow': 'drop-head',
        'x-dead-letter-exchange': 'dlx.payment',
        'x-max-retries': 3,
      }
    };
  }

  return config;
}

/**
 * Queue configuration presets for different business scenarios
 */
export const PAYMENT_QUEUE_PRESETS = {
  // Real-time payment processing
  REAL_TIME: {
    durable: true,
    maxLength: 50000,
    messageTtl: 3600000, // 1 hour
    arguments: {
      'x-message-ttl': 3600000,
      'x-max-length': 50000,
      'x-overflow': 'reject-publish',
      'x-max-retries': 2,
    }
  },

  // Batch payment processing
  BATCH_PROCESSING: {
    durable: true,
    maxLength: 100000,
    messageTtl: 86400000, // 24 hours
    arguments: {
      'x-message-ttl': 86400000,
      'x-max-length': 100000,
      'x-overflow': 'drop-head',
      'x-max-retries': 5,
    }
  },

  // Administrative updates
  ADMINISTRATIVE: {
    durable: true,
    maxLength: 2000,
    messageTtl: 43200000, // 12 hours
    arguments: {
      'x-message-ttl': 43200000,
      'x-max-length': 2000,
      'x-overflow': 'drop-head',
      'x-max-retries': 2,
    }
  },

  // Revenue-critical operations
  REVENUE_CRITICAL: {
    durable: true,
    maxLength: 20000,
    messageTtl: 7200000, // 2 hours
    arguments: {
      'x-message-ttl': 7200000,
      'x-max-length': 20000,
      'x-overflow': 'reject-publish',
      'x-max-retries': 3,
    }
  },
} as const;

/**
 * Environment-specific configuration overrides
 */
export function getEnvironmentConfig() {
  const env = process.env['NODE_ENV'] || 'development';

  switch (env) {
    case 'production':
      return {
        multiplier: 1.0, // Use full capacity
        ttlMultiplier: 1.0,
      };

    case 'staging':
      return {
        multiplier: 0.5, // Half capacity for staging
        ttlMultiplier: 0.5,
      };

    case 'development':
      return {
        multiplier: 0.1, // Small queues for dev
        ttlMultiplier: 0.1,
      };

    default:
      return {
        multiplier: 0.1,
        ttlMultiplier: 0.1,
      };
  }
}

/**
 * Apply environment-specific scaling to queue config
 */
export function scaleQueueConfig(config: any) {
  const { multiplier, ttlMultiplier } = getEnvironmentConfig();

  return {
    ...config,
    maxLength: Math.max(100, Math.floor(config.maxLength * multiplier)),
    messageTtl: Math.max(60000, Math.floor(config.messageTtl * ttlMultiplier)), // Min 1 minute
    arguments: {
      ...config.arguments,
      'x-max-length': Math.max(100, Math.floor(config.arguments['x-max-length'] * multiplier)),
      'x-message-ttl': Math.max(60000, Math.floor(config.arguments['x-message-ttl'] * ttlMultiplier)),
    }
  };
}
