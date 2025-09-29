import { User, UserRole } from '@app/database';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '@app/models/auth';
import {
  CreateUserDto,
  CreateUserResponseDto,
  QueryUsersDto,
  UpdateUserDto,
  UserDetailResponseDto,
  UserListResponseDto,
  UserResponseDto,
  UserService,
} from '@app/models/user';
import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT-auth')
@UseInterceptors(ClassSerializerInterceptor)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new user',
    description:
      'Creates a new user account with the provided information. Admin only.',
  })
  @ApiCreatedResponse({
    description: 'User has been successfully created',
    type: CreateUserResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async create(
    @Body(ValidationPipe) createUserDto: CreateUserDto,
  ): Promise<CreateUserResponseDto> {
    // Only admins can create users directly (registration is handled by auth service)
    const user = await this.userService.create(createUserDto);

    return {
      message: 'User created successfully',
      user: this.userService.toUserDetailResponseDto(user) as UserResponseDto,
    };
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get all users',
    description:
      'Retrieves a paginated list of users with optional filtering and sorting. Admin only.',
  })
  @ApiOkResponse({
    description: 'Users retrieved successfully',
    type: UserListResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async findAll(
    @Query(ValidationPipe) queryDto: QueryUsersDto,
  ): Promise<UserListResponseDto> {
    return this.userService.findAll(queryDto);
  }

  @Get('profile')
  @ApiOperation({
    summary: 'Get current user profile',
    description: "Retrieves the authenticated user's own profile information",
  })
  @ApiOkResponse({
    description: 'Profile retrieved successfully',
    type: UserDetailResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async getProfile(
    @CurrentUser() currentUser: User,
  ): Promise<UserDetailResponseDto> {
    return this.userService.toUserDetailResponseDto(currentUser);
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({
    summary: 'Get user by ID',
    description: 'Retrieves detailed information for a specific user',
  })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    type: 'integer',
    example: 1,
  })
  @ApiOkResponse({
    description: 'User found successfully',
    type: UserDetailResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<UserDetailResponseDto> {
    const user = await this.userService.findOne(id);
    return this.userService.toUserDetailResponseDto(user);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update user',
    description:
      'Updates user information. Users can only update their own profile unless they have admin privileges.',
  })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    type: 'integer',
    example: 1,
  })
  @ApiOkResponse({
    description: 'User updated successfully',
    type: UserDetailResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body(ValidationPipe) updateUserDto: UpdateUserDto,
    @CurrentUser() currentUser: User,
  ): Promise<UserDetailResponseDto> {
    // Users can only update their own profile unless they are admin
    if (id !== currentUser.id && currentUser.role !== 'admin') {
      throw new ForbiddenException('You can only update your own profile');
    }

    const user = await this.userService.update(id, updateUserDto);
    return this.userService.toUserDetailResponseDto(user);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete user',
    description: 'Soft deletes a user account. Only admins can delete users.',
  })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    type: 'integer',
    example: 1,
  })
  @ApiNoContentResponse({
    description: 'User deleted successfully',
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid or expired token',
  })
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.userService.remove(id);
  }
}
