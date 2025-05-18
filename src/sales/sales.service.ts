import { Injectable } from '@nestjs/common';
import { CreateSaleDto } from './dto/create-sale.dto';
import { SalesRepository } from './sales.repository';
import { User } from '@prisma/client';

@Injectable()
export class SalesService {
  constructor(private salesRepository: SalesRepository) {}

  create(payload: CreateSaleDto, user: User) {
    return this.salesRepository.create(payload, user);
  }
}
