'use client';

import { createApiClient } from '@rental-taydo/api-client';
import { useEffect, useState } from 'react';

import { healthReportSchema, type HealthReportPayload } from '@/lib/health';

type BadgeState =
  | { kind: 'loading' }
  | { kind: 'ok'; report: HealthReportPayload }
  | { kind: 'degraded'; report: HealthReportPayload }
  | { kind: 'unreachable' };

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

/**
 * Hiển thị trạng thái API cho lập trình viên trong lúc phát triển.
 * Không hiển thị bất kỳ dữ liệu nhạy cảm nào — chỉ trạng thái và phiên bản.
 */
export function ApiStatusBadge() {
  const [state, setState] = useState<BadgeState>({ kind: 'loading' });

  useEffect(() => {
    const client = createApiClient({ baseUrl: apiBaseUrl });
    let cancelled = false;

    const load = async (): Promise<void> => {
      try {
        const response = await client.GET('/health');
        const parsed = healthReportSchema.safeParse(response.data?.data);

        if (cancelled) return;

        if (!parsed.success) {
          setState({ kind: 'unreachable' });
          return;
        }
        setState({
          kind: parsed.data.status === 'up' ? 'ok' : 'degraded',
          report: parsed.data,
        });
      } catch {
        if (!cancelled) setState({ kind: 'unreachable' });
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.kind === 'loading') {
    return (
      <span className="inline-flex items-center gap-2 rounded-pill bg-ink-100 px-3 py-1 text-xs text-ink-700">
        <span className="h-2 w-2 animate-pulse rounded-full bg-ink-500" aria-hidden />
        Đang kiểm tra API…
      </span>
    );
  }

  if (state.kind === 'unreachable') {
    return (
      <span className="inline-flex items-center gap-2 rounded-pill bg-accent-500/10 px-3 py-1 text-xs text-accent-600">
        <span className="h-2 w-2 rounded-full bg-accent-500" aria-hidden />
        Chưa kết nối được API
      </span>
    );
  }

  const isOk = state.kind === 'ok';
  const down = state.report.checks.filter((check) => check.status === 'down');

  return (
    <span
      className={
        isOk
          ? 'inline-flex items-center gap-2 rounded-pill bg-brand-100 px-3 py-1 text-xs text-brand-700'
          : 'inline-flex items-center gap-2 rounded-pill bg-accent-500/10 px-3 py-1 text-xs text-accent-600'
      }
      title={down.map((check) => check.name).join(', ') || 'Tất cả phụ thuộc hoạt động'}
    >
      <span
        className={
          isOk ? 'h-2 w-2 rounded-full bg-brand-500' : 'h-2 w-2 rounded-full bg-accent-500'
        }
        aria-hidden
      />
      {isOk ? `API v${state.report.version} hoạt động` : 'API suy giảm'}
    </span>
  );
}
