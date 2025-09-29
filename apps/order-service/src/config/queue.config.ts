import { QUEUES } from '@app/messaging';

/**
 * Queue configuration for Order Service
 * These queues handle payment-related events that affect orders
 */
export const ORDER_QUEUE_CONFIGS = {
  // High-priority: Payment completed - critical for order fulfillment
  [QUEUES.ORDER_PAYMENT_COMPLETED]: {
    durable: true,
    maxLength: 10000,
    messageTtl: 86400000, // 24 hours - important for accounting
    arguments: {
      'x-message-ttl': 86400000,
      'x-max-length': 10000,
      'x-max-length-bytes': 2097152, // 2MB
      'x-overflow': 'reject-publish', // Don't lose successful payments
      'x-dead-letter-exchange': 'dlx.order',
      'x-dead-letter-routing-key': 'payment.completed.failed',
      'x-max-retries': 3,
    }
  },

  // Medium-priority: Payment failed - needs customer notification
  [QUEUES.ORDER_PAYMENT_FAILED]: {
    durable: true,
    maxLength: 5000,
    messageTtl: 43200000, // 12 hours - customer service follow-up
    arguments: {
      'x-message-ttl': 43200000,
      'x-max-length': 5000,
      'x-max-length-bytes': 1048576, // 1MB
      'x-overflow': 'drop-head', // OK to drop old failures
      'x-dead-letter-exchange': 'dlx.order',
      'x-dead-letter-routing-key': 'payment.failed.failed',
      'x-max-retries': 5, // More retries for customer communication
    }
  },

  // Medium-priority: Payment cancelled - update order status
  [QUEUES.ORDER_PAYMENT_CANCELLED]: {
    durable: true,
    maxLength: 2000,
    messageTtl: 21600000, // 6 hours - not time-critical
    arguments: {
      'x-message-ttl': 21600000,
      'x-max-length': 2000,
      'x-max-length-bytes': 524288, // 512KB
      'x-overflow': 'drop-head',
      'x-dead-letter-exchange': 'dlx.order',
      'x-dead-letter-routing-key': 'payment.cancelled.failed',
      'x-max-retries': 3,
    }
  },

  // Low-priority: Payment refunded - accounting purposes
  [QUEUES.ORDER_PAYMENT_REFUNDED]: {
    durable: true,
    maxLength: 3000,
    messageTtl: 172800000, // 48 hours - accounting has time
    arguments: {
      'x-message-ttl': 172800000,
      'x-max-length': 3000,
      'x-max-length-bytes': 1048576, // 1MB
      'x-overflow': 'drop-head',
      'x-dead-letter-exchange': 'dlx.order',
      'x-dead-letter-routing-key': 'payment.refunded.failed',
      'x-max-retries': 2, // Low priority, fewer retries
    }
  },
} as const;

/**
 * Get queue configuration for Order Service
 */
export function getOrderQueueConfig(queueName: string) {
  const config = ORDER_QUEUE_CONFIGS[queueName as keyof typeof ORDER_QUEUE_CONFIGS];

  if (!config) {
    // Default configuration for unknown queues
    return {
      durable: true,
      maxLength: 1000,
      messageTtl: 3600000, // 1 hour
      arguments: {
        'x-message-ttl': 3600000,
        'x-max-length': 1000,
        'x-overflow': 'drop-head',
        'x-dead-letter-exchange': 'dlx.order',
        'x-max-retries': 3,
      }
    };
  }

  return config;
}

/**
 * Queue configuration presets for different priority levels
 */
export const ORDER_QUEUE_PRESETS = {
  HIGH_PRIORITY: {
    durable: true,
    maxLength: 10000,
    messageTtl: 86400000,
    arguments: {
      'x-message-ttl': 86400000,
      'x-max-length': 10000,
      'x-overflow': 'reject-publish',
      'x-max-retries': 3,
    }
  },

  MEDIUM_PRIORITY: {
    durable: true,
    maxLength: 5000,
    messageTtl: 43200000,
    arguments: {
      'x-message-ttl': 43200000,
      'x-max-length': 5000,
      'x-overflow': 'drop-head',
      'x-max-retries': 3,
    }
  },

  LOW_PRIORITY: {
    durable: true,
    maxLength: 2000,
    messageTtl: 21600000,
    arguments: {
      'x-message-ttl': 21600000,
      'x-max-length': 2000,
      'x-overflow': 'drop-head',
      'x-max-retries': 2,
    }
  },
} as const;
