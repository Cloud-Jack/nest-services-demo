import { ConfigService } from '@nestjs/config';
import { config } from 'dotenv';
import { join } from 'path';
import { DataSource } from 'typeorm';
import * as Entities from './entities';

config();
console.log('TypeORM Config - DB Connection:', {
  host: process.env['DB_HOST'] || 'localhost',
  port: process.env['DB_PORT'] || '5434',
  database: process.env['DB_DATABASE'] || 'nestjs_demo',
});

export const createTypeOrmConfig = (configService: ConfigService) => ({
  type: 'postgres' as const,
  host: configService.get<string>('DB_HOST', 'localhost'),
  port: configService.get<number>('DB_PORT', 5434),
  username: configService.get<string>('DB_USERNAME', 'nest_user'),
  password: configService.get<string>('DB_PASSWORD', 'nest_password'),
  database: configService.get<string>('DB_DATABASE', 'nest_services_db'),
  entities: [...Object.values(Entities)],
  autoLoadEntities: true,
  synchronize: false,
  logging: false,
  ssl: configService.get<string>('DB_SSL', 'false') === 'true',
  extra: {
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  },
});

// For CLI usage
export default new DataSource({
  type: 'postgres',
  host: process.env['DB_HOST'] ?? 'localhost',
  port: parseInt(process.env['DB_PORT'] ?? '5434', 10),
  username: process.env['DB_USERNAME'] ?? 'nest_user',
  password: process.env['DB_PASSWORD'] ?? 'nest_password',
  database: process.env['DB_DATABASE'] ?? 'nest_services_db',
  migrations: [join(__dirname, 'migrations/*{.ts,.js}')],
  synchronize: false,
  logging: process.env['NODE_ENV'] === 'development',
});
