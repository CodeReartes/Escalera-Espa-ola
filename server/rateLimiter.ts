import type { Request, Response, NextFunction } from 'express';

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || req.ip || 'unknown';
}

/**
 * Lightweight in-memory fixed-window rate limiter to protect public API routes
 * without introducing external Redis dependencies.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const { windowMs, maxRequests, message = 'Demasiadas solicitudes. Esperá unos segundos.' } = options;
  const buckets = new Map<string, Bucket>();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets.entries()) {
      if (now >= bucket.resetAt) {
        buckets.delete(key);
      }
    }
  }, Math.max(30_000, windowMs));
  cleanup.unref?.();

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = getClientIp(req);
    const now = Date.now();
    const existing = buckets.get(ip);

    if (!existing || now >= existing.resetAt) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    existing.count += 1;
    if (existing.count > maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        success: false,
        error: message,
      });
    }

    return next();
  };
}

/**
 * Per-socket sliding message counter to guard WebSockets against spam bursts.
 */
export function createSocketRateGuard(maxMessages: number, windowMs: number) {
  let count = 0;
  let resetAt = Date.now() + windowMs;

  return (): boolean => {
    const now = Date.now();
    if (now >= resetAt) {
      count = 1;
      resetAt = now + windowMs;
      return true;
    }
    count += 1;
    return count <= maxMessages;
  };
}
