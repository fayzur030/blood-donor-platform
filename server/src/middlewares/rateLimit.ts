import type { NextFunction, Request, Response } from "express";

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

type RateLimitOptions = {
  windowMs: number;
  limit: number;
  message: string;
  keyPrefix?: string;
  maxBuckets?: number;
  useAuthenticatedUser?: boolean;
};

export function getClientIp(req: Request): string {
  return req.ip ?? req.socket.remoteAddress ?? "unknown";
}

export function createRateLimiter(options: RateLimitOptions) {
  const buckets = new Map<string, RateLimitBucket>();
  const maxBuckets = options.maxBuckets ?? 10_000;
  const keyPrefix = options.keyPrefix ?? "ip";

  return function rateLimit(req: Request, res: Response, next: NextFunction) {
    const now = Date.now();
    const authUserId = options.useAuthenticatedUser
      ? res.locals.authUser?.authUserId
      : undefined;
    const bucketKey = authUserId
      ? `user:${authUserId}`
      : `${keyPrefix}:${getClientIp(req)}`;
    let bucket = buckets.get(bucketKey);

    if (!bucket || bucket.resetAt <= now) {
      if (buckets.size >= maxBuckets) {
        for (const [key, entry] of buckets) {
          if (entry.resetAt <= now) buckets.delete(key);
        }

        if (buckets.size >= maxBuckets) {
          res.status(429).json({
            success: false,
            message: options.message,
          });
          return;
        }
      }

      bucket = { count: 0, resetAt: now + options.windowMs };
      buckets.set(bucketKey, bucket);
    }

    if (bucket.count >= options.limit) {
      res.setHeader(
        "Retry-After",
        Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
      );
      res.status(429).json({
        success: false,
        message: options.message,
      });
      return;
    }

    bucket.count += 1;
    next();
  };
}
