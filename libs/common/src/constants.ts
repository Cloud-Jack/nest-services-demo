// API Response constants
export const API_RESPONSE = {
  SUCCESS: 'success',
  ERROR: 'error',
  CREATED: 'created',
  UPDATED: 'updated',
  DELETED: 'deleted',
} as const;

// HTTP Status Messages
export const HTTP_MESSAGES = {
  UNAUTHORIZED: 'Unauthorized access',
  FORBIDDEN: 'Access forbidden',
  NOT_FOUND: 'Resource not found',
  VALIDATION_ERROR: 'Validation failed',
  INTERNAL_ERROR: 'Internal server error',
} as const;

// Service Names
export const SERVICES = {
  AUTH: 'AUTH_SERVICE',
  USER: 'USER_SERVICE',
  NOTIFICATION: 'NOTIFICATION_SERVICE',
  ORDER: 'ORDER_SERVICE',
} as const;

// Queue Names
export const QUEUES = {
  EMAIL: 'email_queue',
  SMS: 'sms_queue',
  PUSH_NOTIFICATION: 'push_notification_queue',
  ORDER_PROCESSING: 'order_processing_queue',
  USER_EVENTS: 'user_events_queue',
} as const;

// Cache Keys
export const CACHE_KEYS = {
  USER_PROFILE: 'user_profile:',
  USER_PERMISSIONS: 'user_permissions:',
  TOKEN_BLACKLIST: 'token_blacklist:',
  REFRESH_TOKEN: 'refresh_token:',
} as const;

// Default Values
export const DEFAULTS = {
  PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
  CACHE_TTL: 300, // 5 minutes
  JWT_EXPIRES_IN: '15m',
  JWT_REFRESH_EXPIRES_IN: '7d',
} as const;
