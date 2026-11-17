import { Injectable } from '@nestjs/common';

interface Bucket {
  hits: number[];
}

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSec: number;
}

/**
 * Rate limiter cửa sổ trượt trong tiến trình.
 *
 * Giai đoạn 2 chưa có Redis tập trung nên giới hạn theo từng instance; khi scale ngang
 * phải chuyển sang Redis (ghi nhận ở docs/AGENT_PROGRESS mục 6.2). Hàm thuần, dễ thay thế.
 */
@Injectable()
export class RateLimitService {
  private readonly buckets = new Map<string, Bucket>();

  consume(
    key: string,
    limit: number,
    windowSeconds: number,
    now: number = Date.now(),
  ): RateLimitResult {
    const windowStart = now - windowSeconds * 1000;
    const bucket = this.buckets.get(key) ?? { hits: [] };
    const hits = bucket.hits.filter((timestamp) => timestamp > windowStart);

    if (hits.length >= limit) {
      const oldest = hits[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowSeconds * 1000 - now) / 1000));
      bucket.hits = hits;
      this.buckets.set(key, bucket);
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    hits.push(now);
    bucket.hits = hits;
    this.buckets.set(key, bucket);
    this.cleanup(now, windowSeconds);
    return { allowed: true, remaining: limit - hits.length, retryAfterSec: 0 };
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }

  private cleanup(now: number, windowSeconds: number): void {
    if (this.buckets.size < 5_000) return;
    const windowStart = now - windowSeconds * 1000;
    for (const [key, bucket] of this.buckets) {
      if (bucket.hits.every((timestamp) => timestamp <= windowStart)) {
        this.buckets.delete(key);
      }
    }
  }
}
