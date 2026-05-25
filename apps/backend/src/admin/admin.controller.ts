import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { AdminService } from './admin.service';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@UseGuards(RolesGuard)
@Controller('admin')
export class AdminController {
  constructor(private admin: AdminService) {}

  @Get('users')
  getUsers(@Query('page') page?: number, @Query('pageSize') pageSize?: number) {
    return this.admin.getUsers(page, pageSize);
  }

  @Get('transactions')
  getTransactions(
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
  ) {
    return this.admin.getAllTransactions(page, pageSize);
  }

  @Get('failed-payments')
  getFailed() {
    return this.admin.getFailedPayments();
  }

  @Get('analytics')
  getAnalytics() {
    return this.admin.getAnalytics();
  }

  @Get('system-logs')
  getLogs(@Query('limit') limit?: number) {
    return this.admin.getSystemLogs(limit);
  }
}
