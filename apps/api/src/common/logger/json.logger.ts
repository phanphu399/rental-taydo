import type { LoggerService } from '@nestjs/common';

type LogLevel = 'info' | 'warn' | 'error' | 'debug' | 'verbose' | 'fatal';

/**
 * Logger JSON một dòng cho mỗi sự kiện — thân thiện với Loki/CloudWatch.
 * Không log object thô vì có thể chứa PII (AGENTS.md mục 8.5).
 */
export class JsonLogger implements LoggerService {
  constructor(private readonly appVersion: string) {}

  log(message: unknown, context?: string): void {
    this.write('info', message, context);
  }

  error(message: unknown, trace?: string, context?: string): void {
    this.write('error', message, context, trace);
  }

  warn(message: unknown, context?: string): void {
    this.write('warn', message, context);
  }

  debug(message: unknown, context?: string): void {
    this.write('debug', message, context);
  }

  verbose(message: unknown, context?: string): void {
    this.write('verbose', message, context);
  }

  fatal(message: unknown, context?: string): void {
    this.write('fatal', message, context);
  }

  private write(level: LogLevel, message: unknown, context?: string, trace?: string): void {
    const entry: Record<string, unknown> = {
      time: new Date().toISOString(),
      level,
      version: this.appVersion,
      msg: typeof message === 'string' ? message : safeStringify(message),
    };
    if (context !== undefined) entry['context'] = context;
    if (trace !== undefined) entry['trace'] = trace;

    const line = `${JSON.stringify(entry)}\n`;
    if (level === 'error' || level === 'fatal') {
      process.stderr.write(line);
    } else {
      process.stdout.write(line);
    }
  }
}

function safeStringify(value: unknown): string {
  try {
    return typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value);
  } catch {
    return '[unserializable]';
  }
}
