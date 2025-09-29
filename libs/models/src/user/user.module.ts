import { RefreshToken, User } from '@app/database';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserService } from './services';

// Create a TypeOrmModule with User entity that can be shared
const UserTypeOrmModule = TypeOrmModule.forFeature([User, RefreshToken]);

@Module({
  imports: [
    // DatabaseModule,
    UserTypeOrmModule,
  ],
  providers: [UserService],
  exports: [UserService, UserTypeOrmModule],
})
export class UserModule {}
