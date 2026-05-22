import { Logger, OnModuleInit } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { RealtimeService } from '../realtime/realtime.service';
import { RealtimeEvents } from '@hms/shared';

@WebSocketGateway({ namespace: '/ws/opd', cors: { origin: true, credentials: true } })
export class OpdQueueGateway
  implements OnModuleInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(OpdQueueGateway.name);
  @WebSocketServer() server!: Server;

  constructor(private realtime: RealtimeService) {}

  async onModuleInit() {
    await this.realtime.subscribe(RealtimeEvents.OPD_QUEUE_UPDATED, (payload) => {
      const data = payload as { doctorId: string };
      this.server.to(`doctor:${data.doctorId}`).emit('queue:updated', payload);
      this.server.to('all').emit('queue:updated', payload);
    });
  }

  handleConnection(socket: Socket) {
    const doctorId = (socket.handshake.query.doctorId as string | undefined) ?? null;
    socket.join('all');
    if (doctorId) socket.join(`doctor:${doctorId}`);
    this.logger.debug(`ws connect ${socket.id} doctorId=${doctorId ?? '-'}`);
  }

  handleDisconnect(socket: Socket) {
    this.logger.debug(`ws disconnect ${socket.id}`);
  }
}
