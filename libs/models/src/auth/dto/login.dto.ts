import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export interface DeviceInfo {
  userAgent?: string;
  ipAddress?: string;
  deviceName?: string;
  deviceType?: 'mobile' | 'desktop' | 'tablet' | 'unknown';
}

export class LoginDto {
  @ApiProperty({
    description: 'User email address',
    example: 'user@example.com',
  })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;

  @ApiProperty({
    description: 'User password',
    example: 'SecurePassword123!',
    minLength: 8,
  })
  @IsString({ message: 'Password must be a string' })
  @IsNotEmpty({ message: 'Password is required' })
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @ApiProperty({
    description: 'Device information for session tracking',
    required: false,
    type: 'object',
    properties: {
      userAgent: { type: 'string' },
      ipAddress: { type: 'string' },
      deviceName: { type: 'string' },
      deviceType: { type: 'string', enum: ['mobile', 'desktop', 'tablet', 'unknown'] },
    },
  })
  @IsOptional()
  deviceInfo?: DeviceInfo;
}
