import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';

@Injectable()
export class TokenRevocationStore {
  private readonly revokedJtis = new Set<string>();

  revoke(jti: string): void {
    // Store a one-way hash of the jti; raw tokens are never persisted
    const hash = createHash('sha256').update(jti).digest('hex');
    this.revokedJtis.add(hash);
  }

  isRevoked(jti: string): boolean {
    const hash = createHash('sha256').update(jti).digest('hex');
    return this.revokedJtis.has(hash);
  }
}
