import { Module } from '@nestjs/common';
import { AppointmentsModule } from '../appointments/appointments.module';
import { OpdQueueController } from './opd-queue.controller';
import { OpdQueueGateway } from './opd-queue.gateway';

@Module({
  imports: [AppointmentsModule],
  controllers: [OpdQueueController],
  providers: [OpdQueueGateway],
})
export class OpdQueueModule {}
