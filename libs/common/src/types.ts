export type Environment = 'development' | 'staging' | 'production' | 'test';

export type SortOrder = 'ASC' | 'DESC';

export type ServiceName =
  | 'API_GATEWAY'
  | 'AUTH_SERVICE'
  | 'USER_SERVICE'
  | 'NOTIFICATION_SERVICE'
  | 'ORDER_SERVICE';

export type QueueName =
  | 'email_queue'
  | 'sms_queue'
  | 'push_notification_queue'
  | 'order_processing_queue'
  | 'user_events_queue';

export type DatabaseEntity =
  | 'user'
  | 'order'
  | 'notification'
  | 'refresh_token';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type LogContext = Record<string, unknown>;

export type ValidationError = {
  field: string;
  message: string;
  value?: unknown;
};

export type ServiceConfig = {
  name: ServiceName;
  port: number;
  version: string;
  description: string;
};

export type DatabaseConfig = {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  ssl?: boolean;
  synchronize?: boolean;
  logging?: boolean;
};

export type RedisConfig = {
  host: string;
  port: number;
  password?: string;
  db?: number;
  ttl?: number;
};

export type RabbitMQConfig = {
  host: string;
  port: number;
  username: string;
  password: string;
  vhost?: string;
};
