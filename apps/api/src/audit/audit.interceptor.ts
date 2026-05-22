import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { AuditAction } from '@prisma/client';
import { AuditService } from './audit.service';
import { JwtPayload } from '../auth/auth.service';

/**
 * Records a row in AuditEvent for every mutating HTTP request (POST/PATCH/PUT/DELETE).
 * GETs are skipped to keep audit volume sane — add explicit calls to AuditService.record
 * when you need read-access auditing for protected resources (e.g. EHR reads).
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private audit: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const req = context.switchToHttp().getRequest();
    const method = req.method as string;
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return next.handle();

    const user = req.user as JwtPayload | undefined;
    const path = req.url as string;
    const entity = path.split('?')[0].split('/').filter(Boolean).slice(1, 3).join('/') || 'unknown';

    const action: AuditAction =
      method === 'POST' ? AuditAction.CREATE : method === 'DELETE' ? AuditAction.DELETE : AuditAction.UPDATE;

    return next.handle().pipe(
      tap((response: unknown) => {
        const entityId =
          response && typeof response === 'object' && 'id' in (response as Record<string, unknown>)
            ? String((response as Record<string, unknown>).id)
            : undefined;
        this.audit.record({
          userId: user?.sub,
          action,
          entity,
          entityId,
          metadata: { method, path },
          ipAddress: req.ip,
          userAgent: req.headers['user-agent'],
        });
      }),
    );
  }
}
