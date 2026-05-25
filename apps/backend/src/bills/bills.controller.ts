import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { BillCategory } from '@prisma/client';
import { BillsService } from './bills.service';
import { CreateBillDto, UpdateBillDto } from './dto/bill.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('bills')
@ApiBearerAuth()
@Controller('bills')
export class BillsController {
  constructor(private bills: BillsService) {}

  @Get()
  @ApiOperation({ summary: 'List bills' })
  findAll(
    @CurrentUser('id') userId: string,
    @Query('category') category?: BillCategory,
    @Query('search') search?: string,
    @Query('sortBy') sortBy?: string,
    @Query('status') status?: 'upcoming' | 'overdue' | 'paid',
  ) {
    return this.bills.findAll(userId, { category, search, sortBy, status });
  }

  @Get('dashboard-stats')
  dashboardStats(@CurrentUser('id') userId: string) {
    return this.bills.getDashboardStats(userId);
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.bills.findOne(userId, id);
  }

  @Post()
  create(@CurrentUser('id') userId: string, @Body() dto: CreateBillDto) {
    return this.bills.create(userId, dto);
  }

  @Put(':id')
  update(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateBillDto,
  ) {
    return this.bills.update(userId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.bills.remove(userId, id);
  }

  @Put(':id/auto-pay')
  toggleAutoPay(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body('enabled') enabled: boolean,
  ) {
    return this.bills.toggleAutoPay(userId, id, enabled);
  }

  @Put(':id/pause')
  pause(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body('paused') paused: boolean,
  ) {
    return this.bills.pause(userId, id, paused);
  }
}
