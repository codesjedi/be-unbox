import { Injectable } from '@nestjs/common';
import { pbkdf2Sync, randomBytes } from 'crypto';

@Injectable()
export class HashService {
  private readonly iterations = 260000;

  generateSalt(length = 16): string {
    return randomBytes(length).toString('hex');
  }

  createHash(password: string): string {
    const salt = this.generateSalt();
    const hash = pbkdf2Sync(
      password,
      salt,
      this.iterations,
      32,
      'sha256',
    ).toString('base64');
    return `pbkdf2_sha256$${this.iterations}$${salt}$${hash}`;
  }

  checkHash(password: string, djangoHash: string): boolean {
    const [algorithm, iterationsStr, salt, hash] = djangoHash.split('$');
    if (algorithm !== 'pbkdf2_sha256') return false;

    const iterations = parseInt(iterationsStr, 10);
    const derivedKey = pbkdf2Sync(password, salt, iterations, 32, 'sha256');
    const derivedKeyBase64 = derivedKey.toString('base64');

    return derivedKeyBase64 === hash;
  }
}
