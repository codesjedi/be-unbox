import {
  Injectable,
} from '@nestjs/common';
import { SalesRepository } from './sales.repository';
import { User } from '@prisma/client';

@Injectable()
export class SalesRollbackService {
  constructor(
    private salesRepository: SalesRepository,
  ) { }

  revertPackageToDeposit(packageId: string, user: User) {
    return this.salesRepository.revertPackageToDeposit(packageId, user);
  }
}
