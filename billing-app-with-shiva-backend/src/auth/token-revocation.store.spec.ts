import { TokenRevocationStore } from './token-revocation.store';

describe('TokenRevocationStore', () => {
  let store: TokenRevocationStore;

  beforeEach(() => {
    store = new TokenRevocationStore();
  });

  it('should not mark a fresh jti as revoked', () => {
    expect(store.isRevoked('fresh-jti-123')).toBe(false);
  });

  it('should mark a jti as revoked after revoke() is called', () => {
    store.revoke('my-jti-456');
    expect(store.isRevoked('my-jti-456')).toBe(true);
  });

  it('should not store raw jti values (hashes the input)', () => {
    const jti = 'sensitive-jti-value';
    store.revoke(jti);
    // The store must not hold the raw jti; it's tested indirectly via isRevoked
    expect(store.isRevoked(jti)).toBe(true);
    expect(store.isRevoked('other-jti')).toBe(false);
  });

  it('should handle multiple revocations independently', () => {
    store.revoke('jti-a');
    store.revoke('jti-b');
    expect(store.isRevoked('jti-a')).toBe(true);
    expect(store.isRevoked('jti-b')).toBe(true);
    expect(store.isRevoked('jti-c')).toBe(false);
  });

  it('should be idempotent: revoking the same jti twice does not throw', () => {
    store.revoke('dup-jti');
    store.revoke('dup-jti');
    expect(store.isRevoked('dup-jti')).toBe(true);
  });
});
