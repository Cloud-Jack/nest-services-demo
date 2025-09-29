import { User } from '@app/database';
import {
    BadRequestException,
    ConflictException,
    Injectable,
    InternalServerErrorException,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { Repository, SelectQueryBuilder } from 'typeorm';
import {
    ChangePasswordDto,
    CreateUserDto,
    QueryUsersDto,
    UpdateUserDto,
    UserDetailResponseDto,
    UserListResponseDto,
    UserResponseDto,
} from '../dto';

@Injectable()
export class UserService {
  private readonly saltRounds = 12;

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Create a new user
   */
  async create(createUserDto: CreateUserDto): Promise<User> {
    const { email, password, ...userData } = createUserDto;

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    try {
      // Hash password
      const hashedPassword = await this.hashPassword(password);

      // Generate email verification token
      const emailVerificationToken = this.generateVerificationToken();

      // Create user entity
      const user = this.userRepository.create({
        email,
        password: hashedPassword,
        emailVerificationToken,
        ...userData,
      });

      // Save user
      return await this.userRepository.save(user);
    } catch (error) {
      throw new InternalServerErrorException('Failed to create user');
    }
  }

  /**
   * Find all users with pagination and filtering
   */
  async findAll(queryDto: QueryUsersDto): Promise<UserListResponseDto> {
    const {
      page = 1,
      limit = 10,
      search,
      role,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = queryDto;

    try {
      const queryBuilder = this.createUserQueryBuilder();

      // Apply search filter
      if (search) {
        queryBuilder.andWhere(
          '(user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.email ILIKE :search)',
          { search: `%${search}%` },
        );
      }

      // Apply role filter
      if (role) {
        queryBuilder.andWhere('user.role = :role', { role });
      }

      // Apply status filter
      if (status) {
        queryBuilder.andWhere('user.status = :status', { status });
      }

      // Apply sorting
      const allowedSortFields = ['id', 'email', 'firstName', 'lastName', 'createdAt', 'updatedAt', 'lastLoginAt'];
      if (allowedSortFields.includes(sortBy)) {
        queryBuilder.orderBy(`user.${sortBy}`, sortOrder.toUpperCase() as 'ASC' | 'DESC');
      }

      // Apply pagination
      const skip = (page - 1) * limit;
      queryBuilder.skip(skip).take(limit);

      // Execute query
      const [users, total] = await queryBuilder.getManyAndCount();

      return {
        users: users.map(user => this.toUserResponseDto(user)),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (error) {
      throw new InternalServerErrorException('Failed to fetch users');
    }
  }

  /**
   * Find user by ID
   */
  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { email },
    });
  }

  /**
   * Update user
   */
  async update(id: number, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    // Check if email is being updated and if it's already taken
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingUser = await this.findByEmail(updateUserDto.email);
      if (existingUser) {
        throw new ConflictException('Email already in use');
      }
    }

    try {
      // Update user properties
      Object.assign(user, updateUserDto);

      // If email is updated, reset verification
      if (updateUserDto.email && updateUserDto.email !== user.email) {
        user.emailVerifiedAt = undefined;
        user.emailVerificationToken = this.generateVerificationToken();
      }

      return await this.userRepository.save(user);
    } catch (error) {
      throw new InternalServerErrorException('Failed to update user');
    }
  }

  /**
   * Change user password
   */
  async changePassword(id: number, changePasswordDto: ChangePasswordDto): Promise<void> {
    const { currentPassword, newPassword } = changePasswordDto;
    const user = await this.findOne(id);

    // Verify current password if provided
    if (currentPassword) {
      const isCurrentPasswordValid = await this.verifyPassword(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        throw new BadRequestException('Current password is incorrect');
      }
    }

    try {
      // Hash new password
      const hashedPassword = await this.hashPassword(newPassword);

      // Update password and reset login attempts
      user.password = hashedPassword;
      user.resetLoginAttempts();
      user.clearResetPasswordToken();

      await this.userRepository.save(user);
    } catch (error) {
      throw new InternalServerErrorException('Failed to change password');
    }
  }

  /**
   * Soft delete user
   */
  async remove(id: number): Promise<void> {
    const user = await this.findOne(id);

    try {
      await this.userRepository.softRemove(user);
    } catch (error) {
      throw new InternalServerErrorException('Failed to delete user');
    }
  }

  /**
   * Verify user email
   */
  async verifyEmail(token: string): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { emailVerificationToken: token },
    });

    if (!user) {
      throw new BadRequestException('Invalid verification token');
    }

    try {
      user.verifyEmail();
      await this.userRepository.save(user);
    } catch (error) {
      throw new InternalServerErrorException('Failed to verify email');
    }
  }

  /**
   * Send password reset token
   */
  async initiatePasswordReset(email: string): Promise<void> {
    const user = await this.findByEmail(email);

    if (!user) {
      // Don't reveal if user exists
      return;
    }

    try {
      const resetToken = this.generateResetToken();
      user.setResetPasswordToken(resetToken);

      await this.userRepository.save(user);

      // TODO: Send email with reset token
    } catch (error) {
      throw new InternalServerErrorException('Failed to initiate password reset');
    }
  }

  /**
   * Reset password using token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { resetPasswordToken: token },
    });

    if (!user || !user.resetPasswordExpiresAt || user.resetPasswordExpiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    try {
      const hashedPassword = await this.hashPassword(newPassword);
      user.password = hashedPassword;
      user.clearResetPasswordToken();
      user.resetLoginAttempts();

      await this.userRepository.save(user);
    } catch (error) {
      throw new InternalServerErrorException('Failed to reset password');
    }
  }

  /**
   * Handle login attempt
   */
  async handleLoginAttempt(user: User, success: boolean): Promise<void> {
    try {
      if (success) {
        user.resetLoginAttempts();
        user.updateLastLogin();
      } else {
        user.incrementLoginAttempts();

        // Lock account after 5 failed attempts
        if (user.loginAttempts >= 5) {
          user.lockAccount(30); // Lock for 30 minutes
        }
      }

      await this.userRepository.save(user);
    } catch (error) {
      throw new InternalServerErrorException('Failed to handle login attempt');
    }
  }

  /**
   * Hash password
   */
  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  /**
   * Verify password
   */
  private async verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * Generate verification token
   */
  private generateVerificationToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Generate reset token
   */
  private generateResetToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Create base query builder
   */
  private createUserQueryBuilder(): SelectQueryBuilder<User> {
    return this.userRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.email',
        'user.firstName',
        'user.lastName',
        'user.role',
        'user.status',
        'user.phoneNumber',
        'user.dateOfBirth',
        'user.gender',
        'user.bio',
        'user.profileImageUrl',
        'user.timezone',
        'user.preferredLanguage',
        'user.isEmailNotificationEnabled',
        'user.isSmsNotificationEnabled',
        'user.lastLoginAt',
        'user.emailVerifiedAt',
        'user.phoneVerifiedAt',
        'user.createdAt',
        'user.updatedAt',
      ]);
  }

  /**
   * Convert User entity to UserResponseDto
   */
  private toUserResponseDto(user: User): UserResponseDto {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
      phoneNumber: user.phoneNumber,
      dateOfBirth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : undefined,
      gender: user.gender,
      bio: user.bio,
      profileImageUrl: user.profileImageUrl,
      timezone: user.timezone,
      preferredLanguage: user.preferredLanguage,
      isEmailNotificationEnabled: user.isEmailNotificationEnabled,
      isSmsNotificationEnabled: user.isSmsNotificationEnabled,
      isEmailVerified: user.isEmailVerified,
      isPhoneVerified: user.isPhoneVerified,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  /**
   * Convert User entity to UserDetailResponseDto
   */
  toUserDetailResponseDto(user: User): UserDetailResponseDto {
    return {
      ...this.toUserResponseDto(user),
      emailVerifiedAt: user.emailVerifiedAt,
      phoneVerifiedAt: user.phoneVerifiedAt,
      loginAttempts: user.loginAttempts,
      isLocked: user.isLocked,
      lockedUntil: user.lockedUntil,
    };
  }
}
