import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

type Handler = (payload: unknown) => void;

/**
 * Thin wrapper around two Redis connections (publisher + subscriber) so any
 * NestJS instance can broadcast events horizontally. Gateways subscribe to
 * topics here and re-emit to connected WebSocket clients.
 */
@Injectable()
export class RealtimeService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RealtimeService.name);
  private publisher!: Redis;
  private subscriber!: Redis;
  private handlers = new Map<string, Set<Handler>>();

  constructor() {
    const url = process.env.REDIS_URL ?? 'redis://localhost:6379';
    this.publisher = new Redis(url);
    this.subscriber = new Redis(url);
  }

  async onModuleInit() {

    this.subscriber.on('message', (channel, raw) => {
      const set = this.handlers.get(channel);
      if (!set) return;
      let payload: unknown;
      try {
        payload = JSON.parse(raw);
      } catch {
        payload = raw;
      }
      for (const h of set) {
        try {
          h(payload);
        } catch (err) {
          this.logger.error(`handler for ${channel} threw`, err as Error);
        }
      }
    });
  }

  async onModuleDestroy() {
    await this.publisher?.quit();
    await this.subscriber?.quit();
  }

  async publish(channel: string, payload: unknown) {
    await this.publisher.publish(channel, JSON.stringify(payload));
  }

  async subscribe(channel: string, handler: Handler) {
    if (!this.handlers.has(channel)) {
      this.handlers.set(channel, new Set());
      await this.subscriber.subscribe(channel);
    }
    this.handlers.get(channel)!.add(handler);
  }
}
