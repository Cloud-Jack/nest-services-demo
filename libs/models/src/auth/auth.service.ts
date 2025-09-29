import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { RefreshToken, User } from '@app/database';
import { UserService } from '@app/models/user';
import {
  AuthResponseDto,
  ForgotPasswordDto,
  LoginDto,
  LogoutResponseDto,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto';
import { DeviceInfo } from './dto/login.dto';

export interface JwtPayload {
  sub: number;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

export interface RefreshTokenPayload {
  sub: number;
  email: string;
  tokenId: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private refreshTokenRepository: Repository<RefreshToken>,
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  /**
   * User registration
   */
  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    // Check if user already exists
    const existingUser = await this.userService.findByEmail(registerDto.email);
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Create new user
    const user = await this.userService.create({
      email: registerDto.email,
      password: registerDto.password,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      phoneNumber: registerDto.phone,
    });

    // Generate tokens with device info
    const tokens = await this.generateTokenPair(user, registerDto.deviceInfo);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    };
  }

  /**
   * User login
   */
  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.validateUserCredentials(loginDto.email, loginDto.password);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user is active
    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }

    // Check if user is locked
    if (user.isLocked) {
      throw new UnauthorizedException('Account is locked due to too many failed login attempts');
    }

    // Reset login attempts on successful login
    if (user.loginAttempts > 0) {
      await this.userRepository.update(user.id, {
        loginAttempts: 0,
        lastLoginAt: new Date(),
      });
    } else {
      await this.userRepository.update(user.id, {
        lastLoginAt: new Date(),
      });
    }

    // Generate tokens with device info
    const tokens = await this.generateTokenPair(user, loginDto.deviceInfo);

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    };
  }

  /**
   * Refresh access token using stored refresh token
   */
  async refreshToken(refreshTokenDto: RefreshTokenDto): Promise<Omit<AuthResponseDto, 'user'>> {
    try {
      // Verify the refresh token JWT
      const payload = this.jwtService.verify<RefreshTokenPayload>(refreshTokenDto.refreshToken, {
        secret: process.env['JWT_REFRESH_SECRET'],
      });

      // Find the refresh token in database
      const storedToken = await this.refreshTokenRepository.findOne({
        where: {
          id: payload.tokenId,
          userId: payload.sub,
        },
        relations: ['user'],
      });

      if (!storedToken || !storedToken.isValid) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const user = await this.userService.findOne(payload.sub);
      if (!user || !user.isActive) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Revoke the old refresh token
      storedToken.revoke();
      await this.refreshTokenRepository.save(storedToken);

      // Generate new token pair (reuse device info from previous token)
      let parsedDeviceInfo: any = {};
      try {
        parsedDeviceInfo = storedToken.deviceInfo ? JSON.parse(storedToken.deviceInfo) : {};
      } catch (error) {
        // Handle invalid JSON gracefully
        parsedDeviceInfo = {};
      }

      const deviceInfo: DeviceInfo = {
        userAgent: storedToken.userAgent,
        ipAddress: storedToken.ipAddress,
        deviceName: parsedDeviceInfo.deviceName,
        deviceType: parsedDeviceInfo.deviceType || 'unknown',
      };
      const tokens = await this.generateTokenPair(user, deviceInfo);

      return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresIn: tokens.expiresIn,
        tokenType: tokens.tokenType,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  /**
   * Logout - revoke all or specific refresh tokens
   */
  async logout(userId: number, refreshToken?: string): Promise<LogoutResponseDto> {
    if (refreshToken) {
      // Logout from specific device/session
      try {
        const payload = this.jwtService.verify<RefreshTokenPayload>(refreshToken, {
          secret: process.env['JWT_REFRESH_SECRET'],
        });

        const storedToken = await this.refreshTokenRepository.findOne({
          where: {
            id: payload.tokenId,
            userId: payload.sub,
          },
        });

        if (storedToken && !storedToken.isRevoked) {
          storedToken.revoke();
          await this.refreshTokenRepository.save(storedToken);
        }
      } catch (error) {
        // Token might be invalid, but we still consider logout successful
      }
    } else {
      // Logout from all devices - revoke all refresh tokens
      await this.refreshTokenRepository.update(
        { userId, isRevoked: false },
        { isRevoked: true, revokedAt: new Date() }
      );
    }

    return {
      message: 'Logged out successfully',
    };
  }

  /**
   * Forgot password - send reset email
   */
  async forgotPassword(forgotPasswordDto: ForgotPasswordDto): Promise<{ message: string }> {
    const user = await this.userService.findByEmail(forgotPasswordDto.email);
    if (!user) {
      // Don't reveal if email exists - security best practice
      return { message: 'If the email exists, a password reset link has been sent' };
    }

    // Generate reset token
    const resetToken = uuidv4();
    const resetTokenExpiry = new Date();
    resetTokenExpiry.setHours(resetTokenExpiry.getHours() + 1); // 1 hour expiry

    // Update user with reset token
    await this.userRepository.update(user.id, {
      resetPasswordToken: resetToken,
      resetPasswordExpiresAt: resetTokenExpiry,
    });

    // In a real implementation, you would send an email here
    // For now, we'll just log the token (remove in production)
    console.log(`Password reset token for ${user.email}: ${resetToken}`);

    return { message: 'If the email exists, a password reset link has been sent' };
  }

  /**
   * Reset password using token
   */
  async resetPassword(resetPasswordDto: ResetPasswordDto): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({
      where: { resetPasswordToken: resetPasswordDto.token },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    // Check if token is expired
    if (!user.resetPasswordExpiresAt || user.resetPasswordExpiresAt < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(resetPasswordDto.newPassword, 10);

    // Update password and clear reset token
    await this.userRepository.update(user.id, {
      password: hashedPassword,
      resetPasswordToken: undefined,
      resetPasswordExpiresAt: undefined,
      loginAttempts: 0, // Reset login attempts
    });

    return { message: 'Password reset successfully' };
  }

  /**
   * Validate user credentials
   */
  async validateUserCredentials(email: string, password: string): Promise<User | null> {
    const user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      return null;
    }

    // Check if account is locked
    if (user.isLocked) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      // Increment failed login attempts
      const newAttempts = user.loginAttempts + 1;
      const isLocked = newAttempts >= 5; // Lock after 5 failed attempts

      await this.userRepository.update(user.id, {
        loginAttempts: newAttempts,
        isLocked,
      });

      return null;
    }

    return user;
  }

  /**
   * Generate JWT access and refresh token pair with database storage
   */
  private async generateTokenPair(user: User, deviceInfo?: DeviceInfo): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    tokenType: string;
  }> {
    const tokenId = uuidv4();
    const expiresIn = Number(process.env['JWT_EXPIRES_IN']) || 3600; // 1 hour
    const refreshExpiresAt = new Date();
    refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 7); // 7 days

    // Create access token payload
    const accessPayload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    // Create refresh token payload
    const refreshPayload: RefreshTokenPayload = {
      sub: user.id,
      email: user.email,
      tokenId,
    };

    // Generate JWT tokens
    const [accessToken, refreshTokenJwt] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: process.env['JWT_SECRET'],
        expiresIn: `${expiresIn}s`,
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: process.env['JWT_REFRESH_SECRET'],
        expiresIn: '7d',
      }),
    ]);

    // Store refresh token in database
    const refreshTokenEntity = this.refreshTokenRepository.create({
      id: tokenId,
      token: refreshTokenJwt,
      userId: user.id,
      expiresAt: refreshExpiresAt,
      deviceInfo: deviceInfo ? JSON.stringify(deviceInfo) : undefined,
      ipAddress: deviceInfo?.ipAddress,
      userAgent: deviceInfo?.userAgent,
    });

    await this.refreshTokenRepository.save(refreshTokenEntity);

    return {
      accessToken,
      refreshToken: refreshTokenJwt,
      expiresIn,
      tokenType: 'Bearer',
    };
  }

  /**
   * Get all active sessions for a user
   */
  async getUserSessions(userId: number): Promise<{
    id: string;
    deviceInfo?: string;
    ipAddress?: string;
    userAgent?: string;
    createdAt: Date;
    expiresAt: Date;
  }[]> {
    const sessions = await this.refreshTokenRepository.find({
      where: {
        userId,
        isRevoked: false,
      },
      select: ['id', 'deviceInfo', 'ipAddress', 'userAgent', 'createdAt', 'expiresAt'],
      order: { createdAt: 'DESC' },
    });

    return sessions.filter(session => !session.expiresAt || session.expiresAt > new Date());
  }

  /**
   * Revoke a specific session
   */
  async revokeSession(userId: number, sessionId: string): Promise<boolean> {
    const result = await this.refreshTokenRepository.update(
      {
        id: sessionId,
        userId,
        isRevoked: false,
      },
      {
        isRevoked: true,
        revokedAt: new Date(),
      }
    );

    return (result.affected || 0) > 0;
  }

  /**
   * Clean up expired refresh tokens
   */
  async cleanupExpiredTokens(): Promise<number> {
    const result = await this.refreshTokenRepository
      .createQueryBuilder()
      .delete()
      .from(RefreshToken)
      .where('expiresAt < :now', { now: new Date() })
      .execute();

    return result.affected || 0;
  }

  /**
   * Validate JWT payload
   */
  async validateJwtPayload(payload: JwtPayload): Promise<User | null> {
    const user = await this.userService.findOne(payload.sub);

    if (!user || !user.isActive) {
      return null;
    }

    return user;
  }
}
