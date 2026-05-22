import { Logger, OnModuleInit } from '@nestjs/common';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { RealtimeService } from '../realtime/realtime.service';
import { RealtimeEvents } from '@hms/shared';

@WebSocketGateway({ namespace: '/ws/wards', cors: { origin: true, credentials: true } })
export class WardsGateway implements OnModuleInit, OnGatewayConnection {
  private readonly logger = new Logger(WardsGateway.name);
  @WebSocketServer() server!: Server;

  constructor(private realtime: RealtimeService) {}

  async onModuleInit() {
    await this.realtime.subscribe(RealtimeEvents.WARD_BOARD_UPDATED, (payload) => {
      this.server.emit('board:updated', payload);
    });
  }

  handleConnection(socket: Socket) {
    this.logger.debug(`wards ws connect ${socket.id}`);
  }
}
