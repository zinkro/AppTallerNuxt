/**
 * Phase 3.F — Structured JSON logger
 *
 * Outputs JSON to stdout. All levels: debug, info, warn, error, critical.
 * Sentry hook: if SENTRY_DSN is set, logs that it would send (Sentry not installed).
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'critical'

export interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  stack?: string
  [key: string]: unknown
}

type LogContext = Record<string, unknown>

function log(level: LogLevel, message: string, context: LogContext = {}): void {
  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...context,
  }

  console.log(JSON.stringify(entry))

  // Sentry hook: if DSN configured, note it would be sent (Sentry not installed)
  if (process.env.SENTRY_DSN && (level === 'error' || level === 'critical')) {
    console.log(JSON.stringify({
      timestamp: entry.timestamp,
      level: 'debug',
      message: `[sentry] would send ${level} to Sentry (DSN configured, package not installed)`,
    }))
  }
}

export const logger = {
  debug: (message: string, context?: LogContext) => log('debug', message, context),
  info: (message: string, context?: LogContext) => log('info', message, context),
  warn: (message: string, context?: LogContext) => log('warn', message, context),
  error: (message: string, context?: LogContext) => log('error', message, context),
  critical: (message: string, context?: LogContext) => log('critical', message, context),
}
