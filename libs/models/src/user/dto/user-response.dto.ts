import { UserRole, UserStatus } from '@app/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose, Transform } from 'class-transformer';

@Exclude()
export class UserResponseDto {
  @ApiProperty({
    description: 'User ID',
    example: 1,
  })
  @Expose()
  id: number;

  @ApiProperty({
    description: 'User email address',
    example: 'john.doe@example.com',
  })
  @Expose()
  email: string;

  @ApiProperty({
    description: 'User first name',
    example: 'John',
  })
  @Expose()
  firstName: string;

  @ApiProperty({
    description: 'User last name',
    example: 'Doe',
  })
  @Expose()
  lastName: string;

  @ApiProperty({
    description: 'User full name',
    example: 'John Doe',
  })
  @Expose()
  fullName: string;

  @ApiProperty({
    description: 'User role',
    enum: UserRole,
    example: UserRole.USER,
  })
  @Expose()
  role: UserRole;

  @ApiProperty({
    description: 'User status',
    enum: UserStatus,
    example: UserStatus.ACTIVE,
  })
  @Expose()
  status: UserStatus;

  @ApiPropertyOptional({
    description: 'User phone number',
    example: '+1234567890',
  })
  @Expose()
  phoneNumber?: string;

  @ApiPropertyOptional({
    description: 'User date of birth',
    example: '1990-01-15',
  })
  @Expose()
  @Transform(({ value }) => value ? new Date(value).toISOString().split('T')[0] : undefined)
  dateOfBirth?: string;

  @ApiPropertyOptional({
    description: 'User gender',
    example: 'male',
  })
  @Expose()
  gender?: string;

  @ApiPropertyOptional({
    description: 'User bio',
    example: 'Software engineer passionate about clean code',
  })
  @Expose()
  bio?: string;

  @ApiPropertyOptional({
    description: 'Profile image URL',
    example: 'https://example.com/profile.jpg',
  })
  @Expose()
  profileImageUrl?: string;

  @ApiPropertyOptional({
    description: 'User timezone',
    example: 'America/New_York',
  })
  @Expose()
  timezone?: string;

  @ApiPropertyOptional({
    description: 'Preferred language',
    example: 'en',
  })
  @Expose()
  preferredLanguage?: string;

  @ApiProperty({
    description: 'Email notification preference',
    example: true,
  })
  @Expose()
  isEmailNotificationEnabled: boolean;

  @ApiProperty({
    description: 'SMS notification preference',
    example: true,
  })
  @Expose()
  isSmsNotificationEnabled: boolean;

  @ApiProperty({
    description: 'Whether email is verified',
    example: true,
  })
  @Expose()
  isEmailVerified: boolean;

  @ApiProperty({
    description: 'Whether phone is verified',
    example: false,
  })
  @Expose()
  isPhoneVerified: boolean;

  @ApiProperty({
    description: 'Whether account is active',
    example: true,
  })
  @Expose()
  isActive: boolean;

  @ApiPropertyOptional({
    description: 'Last login timestamp',
    example: '2023-09-22T10:30:00.000Z',
  })
  @Expose()
  lastLoginAt?: Date;

  @ApiProperty({
    description: 'Account creation timestamp',
    example: '2023-09-01T08:00:00.000Z',
  })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Account last update timestamp',
    example: '2023-09-22T10:30:00.000Z',
  })
  @Expose()
  updatedAt: Date;
}

@Exclude()
export class UserDetailResponseDto extends UserResponseDto {
  @ApiPropertyOptional({
    description: 'Email verification timestamp',
    example: '2023-09-01T09:00:00.000Z',
  })
  @Expose()
  emailVerifiedAt?: Date;

  @ApiPropertyOptional({
    description: 'Phone verification timestamp',
    example: '2023-09-01T09:30:00.000Z',
  })
  @Expose()
  phoneVerifiedAt?: Date;

  @ApiProperty({
    description: 'Number of login attempts',
    example: 0,
  })
  @Expose()
  loginAttempts: number;

  @ApiProperty({
    description: 'Whether account is locked',
    example: false,
  })
  @Expose()
  isLocked: boolean;

  @ApiPropertyOptional({
    description: 'Account lock expiry timestamp',
    example: '2023-09-22T11:00:00.000Z',
  })
  @Expose()
  lockedUntil?: Date;
}

export class UserListResponseDto {
  @ApiProperty({
    description: 'List of users',
    type: [UserResponseDto],
  })
  users: UserResponseDto[];

  @ApiProperty({
    description: 'Total number of users',
    example: 100,
  })
  total: number;

  @ApiProperty({
    description: 'Current page number',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Number of items per page',
    example: 10,
  })
  limit: number;

  @ApiProperty({
    description: 'Total number of pages',
    example: 10,
  })
  totalPages: number;
}

export class CreateUserResponseDto {
  @ApiProperty({
    description: 'Success message',
    example: 'User created successfully',
  })
  message: string;

  @ApiProperty({
    description: 'Created user data',
    type: UserResponseDto,
  })
  user: UserResponseDto;
}
