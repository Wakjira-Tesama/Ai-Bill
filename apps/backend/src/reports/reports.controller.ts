import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private reports: ReportsService) {}

  @Get('monthly')
  monthly(
    @CurrentUser('id') userId: string,
    @Query('year') year?: string,
  ) {
    return this.reports.monthlySpending(
      userId,
      year ? parseInt(year, 10) : new Date().getFullYear(),
    );
  }

  @Get('categories')
  categories(
    @CurrentUser('id') userId: string,
    @Query('year') year: string,
    @Query('month') month: string,
  ) {
    return this.reports.categoryBreakdown(
      userId,
      parseInt(year, 10),
      parseInt(month, 10),
    );
  }

  @Get('yearly')
  yearly(
    @CurrentUser('id') userId: string,
    @Query('year') year?: string,
  ) {
    return this.reports.yearlySummary(
      userId,
      year ? parseInt(year, 10) : new Date().getFullYear(),
    );
  }
}
