import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';

@Injectable()
export class HashService {
  createHash(data: string) {
    return createHash('md5').update(data).digest('hex');
  }

  checkHash(data: string, hash: string) {
    return this.createHash(data) === hash;
  }
}
