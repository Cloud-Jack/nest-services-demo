import { UserRole, UserStatus } from '@app/common';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
    IsBoolean,
    IsDateString,
    IsEmail,
    IsEnum,
    IsIn,
    IsOptional,
    IsPhoneNumber,
    IsString,
    IsUrl,
    Length,
    Matches,
    MaxLength,
} from 'class-validator';

export class UpdateUserDto {
  @ApiPropertyOptional({
    description: 'User email address',
    example: 'john.doe@example.com',
  })
  @IsOptional()
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @MaxLength(255, { message: 'Email must not exceed 255 characters' })
  @Transform(({ value }) => value?.toLowerCase()?.trim())
  email?: string;

  @ApiPropertyOptional({
    description: 'User first name',
    example: 'John',
    maxLength: 100,
  })
  @IsOptional()
  @IsString({ message: 'First name must be a string' })
  @Length(1, 100, { message: 'First name must be between 1 and 100 characters' })
  @Transform(({ value }) => value?.trim())
  firstName?: string;

  @ApiPropertyOptional({
    description: 'User last name',
    example: 'Doe',
    maxLength: 100,
  })
  @IsOptional()
  @IsString({ message: 'Last name must be a string' })
  @Length(1, 100, { message: 'Last name must be between 1 and 100 characters' })
  @Transform(({ value }) => value?.trim())
  lastName?: string;

  @ApiPropertyOptional({
    description: 'User role (admin only)',
    enum: UserRole,
  })
  @IsOptional()
  @IsEnum(UserRole, { message: 'Invalid user role' })
  role?: UserRole;

  @ApiPropertyOptional({
    description: 'User status (admin only)',
    enum: UserStatus,
  })
  @IsOptional()
  @IsEnum(UserStatus, { message: 'Invalid user status' })
  status?: UserStatus;

  @ApiPropertyOptional({
    description: 'User phone number',
    example: '+1234567890',
  })
  @IsOptional()
  @IsPhoneNumber(undefined, { message: 'Please provide a valid phone number' })
  phoneNumber?: string;

  @ApiPropertyOptional({
    description: 'User date of birth',
    example: '1990-01-15',
  })
  @IsOptional()
  @IsDateString({}, { message: 'Please provide a valid date of birth' })
  dateOfBirth?: string;

  @ApiPropertyOptional({
    description: 'User gender',
    example: 'male',
    enum: ['male', 'female', 'other'],
  })
  @IsOptional()
  @IsIn(['male', 'female', 'other'], { message: 'Gender must be male, female, or other' })
  gender?: string;

  @ApiPropertyOptional({
    description: 'User bio',
    example: 'Software engineer passionate about clean code',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString({ message: 'Bio must be a string' })
  @MaxLength(1000, { message: 'Bio must not exceed 1000 characters' })
  bio?: string;

  @ApiPropertyOptional({
    description: 'Profile image URL',
    example: 'https://example.com/profile.jpg',
  })
  @IsOptional()
  @IsUrl({}, { message: 'Please provide a valid profile image URL' })
  @MaxLength(500, { message: 'Profile image URL must not exceed 500 characters' })
  profileImageUrl?: string;

  @ApiPropertyOptional({
    description: 'User timezone',
    example: 'America/New_York',
    maxLength: 100,
  })
  @IsOptional()
  @IsString({ message: 'Timezone must be a string' })
  @MaxLength(100, { message: 'Timezone must not exceed 100 characters' })
  timezone?: string;

  @ApiPropertyOptional({
    description: 'Preferred language',
    example: 'en',
    maxLength: 10,
  })
  @IsOptional()
  @IsString({ message: 'Preferred language must be a string' })
  @MaxLength(10, { message: 'Preferred language must not exceed 10 characters' })
  preferredLanguage?: string;

  @ApiPropertyOptional({
    description: 'Email notification preference',
    example: true,
  })
  @IsOptional()
  @IsBoolean({ message: 'Email notification preference must be a boolean' })
  isEmailNotificationEnabled?: boolean;

  @ApiPropertyOptional({
    description: 'SMS notification preference',
    example: true,
  })
  @IsOptional()
  @IsBoolean({ message: 'SMS notification preference must be a boolean' })
  isSmsNotificationEnabled?: boolean;
}

export class ChangePasswordDto {
  @ApiPropertyOptional({
    description: 'Current password (required for authenticated users)',
    example: 'CurrentPass123!',
  })
  @IsOptional()
  @IsString({ message: 'Current password must be a string' })
  currentPassword?: string;

  @ApiPropertyOptional({
    description: 'New password (minimum 8 characters, must include uppercase, lowercase, number, and special character)',
    example: 'NewSecurePass123!',
    minLength: 8,
  })
  @IsString({ message: 'New password must be a string' })
  @Length(8, 128, { message: 'New password must be between 8 and 128 characters' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, {
    message: 'New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
  })
  newPassword: string;
}
