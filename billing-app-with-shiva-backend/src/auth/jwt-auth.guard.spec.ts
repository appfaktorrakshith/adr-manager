import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from './decorators/public.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';
import { TokenRevocationStore } from './token-revocation.store';

function makeGuard(overrides: {
  verifyFn?: () => unknown;
  isPublic?: boolean;
  revokedJti?: string;
}) {
  const jwtService = { verify: overrides.verifyFn ?? jest.fn().mockReturnValue({ sub: 'user1' }) } as unknown as JwtService;
  const store = new TokenRevocationStore();
  if (overrides.revokedJti) store.revoke(overrides.revokedJti);
  const reflector = {
    getAllAndOverride: jest.fn().mockReturnValue(overrides.isPublic ?? false),
  } as unknown as Reflector;
  const configService = {
    getOrThrow: jest.fn().mockReturnValue('test-value'),
  } as any;
  return new JwtAuthGuard(jwtService, store, reflector, configService);
}

function makeContext(authHeader?: string): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ headers: { authorization: authHeader } }),
    }),
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  it('returns true for public routes', () => {
    const guard = makeGuard({ isPublic: true });
    expect(guard.canActivate(makeContext())).toBe(true);
  });

  it('throws UnauthorizedException when no bearer token', () => {
    const guard = makeGuard({});
    expect(() => guard.canActivate(makeContext())).toThrow(UnauthorizedException);
  });

  it('throws when bearer prefix is missing', () => {
    const guard = makeGuard({});
    expect(() => guard.canActivate(makeContext('Basic abc123'))).toThrow(UnauthorizedException);
  });

  it('returns true for a valid token', () => {
    const guard = makeGuard({ verifyFn: jest.fn().mockReturnValue({ sub: 'user1', jti: 'jti-1' }) });
    expect(guard.canActivate(makeContext('Bearer valid.jwt.token'))).toBe(true);
  });

  it('throws for a revoked jti', () => {
    const guard = makeGuard({
      verifyFn: jest.fn().mockReturnValue({ sub: 'user1', jti: 'revoked-jti' }),
      revokedJti: 'revoked-jti',
    });
    expect(() => guard.canActivate(makeContext('Bearer some.token'))).toThrow(UnauthorizedException);
  });

  it('throws when JwtService.verify throws', () => {
    const guard = makeGuard({ verifyFn: jest.fn().mockImplementation(() => { throw new Error('expired'); }) });
    expect(() => guard.canActivate(makeContext('Bearer bad.token'))).toThrow(UnauthorizedException);
  });

  it('re-throws UnauthorizedException from JwtService', () => {
    const guard = makeGuard({
      verifyFn: jest.fn().mockImplementation(() => { throw new UnauthorizedException('custom'); }),
    });
    expect(() => guard.canActivate(makeContext('Bearer bad.token'))).toThrow('custom');
  });
});
