import { ConsoleLogger, type LogLevel } from '@nestjs/common';

const ANSI_RE = /\u001b\[[0-9;]*m|\u001b[0-9;]*m/g;
const REDACT_KEYS = ['authorization', 'password', 'secret', 'token', 'database_url', 'jwt_secret'];

function stripAnsi(str: string): string {
  return str.replace(ANSI_RE, '');
}

function redact(message: string): string {
  let safe = message;
  REDACT_KEYS.forEach((key) => {
    const pattern = new RegExp(`(${key}[^:]*:[^,}\\]\\s]*)([^,}\\]\\s]+)`, 'gi');
    safe = safe.replace(pattern, `$1[REDACTED]`);
  });
  return safe;
}

export class StructuredLogger extends ConsoleLogger {
  protected formatMessage(
    logLevel: LogLevel,
    message: unknown,
    _pidMessage: string,
    _formattedLogLevel: string,
    contextMessage: string,
    _timestampDiff: string,
  ): string {
    const entry = {
      level: logLevel,
      timestamp: new Date().toISOString(),
      context: stripAnsi(contextMessage).replace(/[\[\]]/g, '').trim() || 'App',
      message: redact(
        typeof message === 'string' ? message : JSON.stringify(message),
      ),
    };
    return JSON.stringify(entry) + '\n';
  }

  log(message: unknown, context?: string): void {
    super.log(typeof message === 'string' ? redact(message) : message, context);
  }

  error(message: unknown, stack?: string, context?: string): void {
    super.error(
      typeof message === 'string' ? redact(message) : message,
      stack,
      context,
    );
  }

  warn(message: unknown, context?: string): void {
    super.warn(typeof message === 'string' ? redact(message) : message, context);
  }
}
