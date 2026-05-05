/**
 * TDD: Phase 3.F — logger unit tests
 * Task 1.1
 *
 * Tests: all levels, JSON format valid, context propagation, stack on error
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { logger, type LogEntry } from '../../utils/logger'

describe('logger — JSON output format', () => {
  let consoleSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleSpy.mockRestore()
    vi.unstubAllEnvs()
  })

  it('outputs valid JSON to stdout for debug level', () => {
    logger.debug('test debug message')

    expect(consoleSpy).toHaveBeenCalledOnce()
    const raw = consoleSpy.mock.calls[0][0] as string
    const entry = JSON.parse(raw) as LogEntry

    expect(entry.level).toBe('debug')
    expect(entry.message).toBe('test debug message')
    expect(typeof entry.timestamp).toBe('string')
  })

  it('outputs valid JSON for info level', () => {
    logger.info('test info message')

    const raw = consoleSpy.mock.calls[0][0] as string
    const entry = JSON.parse(raw) as LogEntry

    expect(entry.level).toBe('info')
    expect(entry.message).toBe('test info message')
  })

  it('outputs valid JSON for warn level', () => {
    logger.warn('test warn message')

    const raw = consoleSpy.mock.calls[0][0] as string
    const entry = JSON.parse(raw) as LogEntry

    expect(entry.level).toBe('warn')
    expect(entry.message).toBe('test warn message')
  })

  it('outputs valid JSON for error level', () => {
    logger.error('test error message')

    const raw = consoleSpy.mock.calls[0][0] as string
    const entry = JSON.parse(raw) as LogEntry

    expect(entry.level).toBe('error')
    expect(entry.message).toBe('test error message')
  })

  it('outputs valid JSON for critical level', () => {
    logger.critical('test critical message')

    const raw = consoleSpy.mock.calls[0][0] as string
    const entry = JSON.parse(raw) as LogEntry

    expect(entry.level).toBe('critical')
    expect(entry.message).toBe('test critical message')
  })

  it('propagates context fields into JSON output', () => {
    logger.info('event occurred', { userId: 'u-123', callId: 'SC-001', requestId: 'req-abc' })

    const raw = consoleSpy.mock.calls[0][0] as string
    const entry = JSON.parse(raw) as LogEntry

    expect(entry.userId).toBe('u-123')
    expect(entry.callId).toBe('SC-001')
    expect(entry.requestId).toBe('req-abc')
  })

  it('includes stack trace for error level when Error passed in context', () => {
    const err = new Error('something broke')
    logger.error('operation failed', { error: err.message, stack: err.stack })

    const raw = consoleSpy.mock.calls[0][0] as string
    const entry = JSON.parse(raw) as LogEntry

    expect(entry.stack).toBeDefined()
    expect(typeof entry.stack).toBe('string')
  })

  it('logs Sentry-would-send note when SENTRY_DSN is set', () => {
    vi.stubEnv('SENTRY_DSN', 'https://fake@sentry.io/123')

    logger.error('sentry test error')

    // Should call console.log twice: once for the error, once for sentry note
    expect(consoleSpy).toHaveBeenCalledTimes(2)
    const secondCall = consoleSpy.mock.calls[1][0] as string
    expect(secondCall).toContain('sentry')
  })
})
