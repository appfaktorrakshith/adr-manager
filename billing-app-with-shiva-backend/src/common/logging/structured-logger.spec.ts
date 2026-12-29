import { StructuredLogger } from './structured-logger';

describe('StructuredLogger', () => {
  let logger: StructuredLogger;

  beforeEach(() => {
    logger = new StructuredLogger();
  });

  it('formatMessage produces valid JSON', () => {
    const output = (logger as any).formatMessage(
      'log',
      'Hello world',
      '[1]',
      '[LOG]',
      '[AppContext]',
      '+0ms',
    ) as string;
    expect(() => JSON.parse(output.trim())).not.toThrow();
    const parsed = JSON.parse(output.trim()) as Record<string, unknown>;
    expect(parsed['level']).toBe('log');
    expect(parsed['message']).toBe('Hello world');
  });

  it('strips ANSI escape codes from context', () => {
    const ansiContext = '\u001b[33mMyContext\u001b[39m';
    const output = (logger as any).formatMessage(
      'log',
      'msg',
      '[1]',
      '[LOG]',
      ansiContext,
      '+0ms',
    ) as string;
    const parsed = JSON.parse(output.trim()) as Record<string, unknown>;
    expect(String(parsed['context'])).not.toContain('\u001b');
    expect(String(parsed['context'])).toContain('MyContext');
  });

  it('log() does not throw', () => {
    expect(() => logger.log('test message', 'TestContext')).not.toThrow();
  });

  it('warn() does not throw', () => {
    expect(() => logger.warn('warning message', 'TestContext')).not.toThrow();
  });

  it('error() does not throw', () => {
    expect(() => logger.error('error message', 'stack', 'TestContext')).not.toThrow();
  });
});
