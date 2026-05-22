import { Module } from '@nestjs/common';
import { WardsService } from './wards.service';
import { WardsController } from './wards.controller';
import { BedsController } from './beds.controller';
import { WardsGateway } from './wards.gateway';

@Module({
  providers: [WardsService, WardsGateway],
  controllers: [WardsController, BedsController],
  exports: [WardsService],
})
export class WardsModule {}
