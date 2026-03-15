import { Module } from '@nestjs/common';
import { PrismaModule } from './common/prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { AcademicsModule } from './academics/academics.module';
import { ContentModule } from './content/content.module';
import { TestsModule } from './tests/tests.module';
import { AttemptsModule } from './attempts/attempts.module';
import { AdminImportModule } from './admin-import/admin-import.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UsersModule,
    AcademicsModule,
    ContentModule,
    TestsModule,
    AttemptsModule,
    AdminImportModule,
  ],
})
export class AppModule {}
