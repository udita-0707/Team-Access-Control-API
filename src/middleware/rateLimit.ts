import type { RequestHandler } from "express";
import { redis } from "../config/redis.js";
import { AppError } from "../utils/errors.js";

type RateLimitOptions = {
  windowSeconds: number;
  maxRequests: number;
  keyPrefix: string;
};

export function rateLimit(options: RateLimitOptions): RequestHandler {
  const { windowSeconds, maxRequests, keyPrefix } = options;

  return async (req, res, next) => {
    try {
      // Tradeoff: req.ip alone limits per client address, not per account.
      // Shared NAT / mobile carriers: many users share one bucket (false positives).
      // Credential stuffing with rotating emails: one IP is still capped (good).
      const ip = req.ip ?? "unknown";
      const key = `${keyPrefix}:${ip}`;

      const count = await redis.incr(key);

      if (count === 1) {
        await redis.expire(key, windowSeconds);
      }

      if (count > maxRequests) {
        const ttl = await redis.ttl(key);
        res.setHeader("Retry-After", String(Math.max(ttl, 1)));
        return next(
          new AppError(
            429,
            "TOO_MANY_REQUESTS",
            "Too many requests, please try again later"
          )
        );
      }

      next();
    } catch (err) {
      // Fail-open: if Redis is down, skip rate limiting and allow the request through.
      // During a Redis outage, auth routes (login/signup/refresh) are NOT protected
      // against brute force until Redis recovers. This is an intentional MVP tradeoff —
      // a Redis outage should not lock out all legitimate users. Production may want
      // fail-closed or a local fallback limiter instead.
      console.error("Rate limit Redis error:", err);
      next();
    }
  };
}
