import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@db/prisma/prisma.service';
import { UpdateEmailPartialDto } from '../dto/update-email-partial.dto';

@Injectable()
export class EmailPartialsRepository {
  constructor(private prisma: PrismaService) { }

  findAll() {
    return this.prisma.emailPartial.findMany()
  }

  async update(id: string, data: UpdateEmailPartialDto) {
    const partial = await this.prisma.emailPartial.findUnique({
      where: { id }
    })

    if (!partial) throw new NotFoundException("Email partial not found")

    return this.prisma.emailPartial.update({
      where: { id },
      data
    }
)   
  }
}
