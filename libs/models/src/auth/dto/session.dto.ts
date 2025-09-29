import { ApiProperty } from '@nestjs/swagger';

export class SessionDto {
  @ApiProperty({
    description: 'Unique session identifier',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id: string;

  @ApiProperty({
    description: 'Device information JSON string',
    example: '{"deviceName": "iPhone 12", "deviceType": "mobile"}',
    required: false,
  })
  deviceInfo?: string;

  @ApiProperty({
    description: 'IP address of the device',
    example: '192.168.1.100',
    required: false,
  })
  ipAddress?: string;

  @ApiProperty({
    description: 'User agent string',
    example: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X)',
    required: false,
  })
  userAgent?: string;

  @ApiProperty({
    description: 'Session creation timestamp',
    example: '2023-12-01T10:00:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Session expiration timestamp',
    example: '2023-12-08T10:00:00Z',
  })
  expiresAt: Date;
}

export class RevokeSessionDto {
  @ApiProperty({
    description: 'Session ID to revoke',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  sessionId: string;
}

export class SessionsResponseDto {
  @ApiProperty({
    description: 'List of active sessions',
    type: [SessionDto],
  })
  sessions: SessionDto[];

  @ApiProperty({
    description: 'Total number of active sessions',
    example: 3,
  })
  total: number;
}
