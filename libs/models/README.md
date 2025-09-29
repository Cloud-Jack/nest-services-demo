# Models Library - User Module

This shared library contains user-related business logic, DTOs, and services that can be used across all microservices in the application.

## 🏗️ Architecture

```
libs/models/
├── src/
│   └── user/
│       ├── dto/                    # Data Transfer Objects
│       │   ├── create-user.dto.ts
│       │   ├── update-user.dto.ts
│       │   ├── user-response.dto.ts
│       │   ├── query-users.dto.ts
│       │   └── index.ts
│       ├── services/               # Business Logic
│       │   ├── user.service.ts
│       │   └── index.ts
│       ├── user.module.ts         # NestJS Module
│       └── index.ts
│   └── index.ts                   # Main exports
└── test/
    └── user/
        └── user.service.spec.ts   # Unit tests
```

## 🚀 Usage

### Import in Microservices

```typescript
// In any microservice (auth-service, api-gateway, etc.)
import {
  UserModule,
  UserService,
  CreateUserDto,
  UserResponseDto,
} from '@app/models/user';

@Module({
  imports: [UserModule],
  // ... other configuration
})
export class SomeFeatureModule {}
```

### In Controllers

```typescript
import { CreateUserDto, UserService, UserResponseDto } from '@app/models/user';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  async create(@Body() dto: CreateUserDto): Promise<UserResponseDto> {
    const user = await this.userService.create(dto);
    return this.userService.toUserDetailResponseDto(user);
  }
}
```

## 📦 Available Exports

### DTOs

- `CreateUserDto` - User creation with validation
- `UpdateUserDto` - User updates with validation
- `ChangePasswordDto` - Password change operations
- `QueryUsersDto` - Pagination and filtering
- `UserResponseDto` - Safe user data response
- `UserDetailResponseDto` - Extended user details
- `UserListResponseDto` - Paginated user lists
- `CreateUserResponseDto` - User creation response

### Services

- `UserService` - Complete user business logic
  - CRUD operations
  - Authentication helpers
  - Password management
  - Email verification
  - Account security

### Modules

- `UserModule` - Pre-configured NestJS module with all dependencies

## 🔒 Security Features

- **Password Hashing**: Bcrypt with salt rounds
- **Account Locking**: Failed login attempt protection
- **Email Verification**: Token-based verification
- **Password Reset**: Secure token-based recovery
- **Input Validation**: Comprehensive DTO validation

## 🧪 Testing

```bash
# Run user service tests
npm test -- libs/models/test/user/user.service.spec.ts
```

## 🌐 Microservices Integration

This shared library enables:

- **Auth Service**: User authentication and registration
- **User Service**: User profile management API
- **API Gateway**: User operations routing
- **Notification Service**: User notification preferences
- **Order Service**: User order associations

## 🛠️ Development

The models library follows NestJS best practices:

- **Dependency Injection**: Proper service registration
- **TypeScript**: Full type safety
- **Validation**: Class-validator decorators
- **Documentation**: Swagger/OpenAPI annotations
- **Testing**: Comprehensive unit test coverage

## 📝 Example Implementation

```typescript
// auth-service/src/auth.service.ts
import { UserService } from '@app/models/user';

@Injectable()
export class AuthService {
  constructor(private readonly userService: UserService) {}

  async validateUser(email: string, password: string) {
    const user = await this.userService.findByEmail(email);
    if (
      user &&
      (await this.userService.verifyPassword(password, user.password))
    ) {
      await this.userService.handleLoginAttempt(user, true);
      return user;
    }
    await this.userService.handleLoginAttempt(user, false);
    return null;
  }
}
```

This architecture promotes code reuse, consistency, and maintainability across all microservices while keeping business logic centralized and well-tested.
