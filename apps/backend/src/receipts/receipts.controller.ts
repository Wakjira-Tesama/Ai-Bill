import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ReceiptsService } from './receipts.service';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('receipts')
@ApiBearerAuth()
@Controller('receipts')
export class ReceiptsController {
  constructor(private receipts: ReceiptsService) {}

  @Get()
  @ApiOperation({ summary: 'List receipts' })
  findAll(
    @CurrentUser('id') userId: string,
    @Query('page') page?: number,
    @Query('pageSize') pageSize?: number,
    @Query('month') month?: string,
  ) {
    return this.receipts.findAll(userId, { page, pageSize, month });
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.receipts.findOne(userId, id);
  }

  @Get(':id/download')
  async download(@CurrentUser('id') userId: string, @Param('id') id: string) {
    const receipt = await this.receipts.findOne(userId, id);
    return { url: receipt.pdfUrl || receipt.imageUrl };
  }
}
