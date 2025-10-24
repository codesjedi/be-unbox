import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateEmailTemplateDto } from '../dto/create-email-template.dto';
import { UpdateEmailTemplateDto } from '../dto/update-email-template.dto';
import { PrismaService } from '@db/prisma/prisma.service';
import { paginate } from '@common/utils/pagination.util';
import { EmailTemplateListDto } from '../dto/email-template-list.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class EmailTemplatesRepository {
  constructor(private prisma: PrismaService) { }

  private async throwIfSlugExists(slug: string) {
    slug = slug.toLowerCase()

    const template = await this.prisma.emailTemplate.findUnique({
      where: { slug }
    })

    if (template)
      throw new BadRequestException("Slug already exists")
  }

  async create(payload: CreateEmailTemplateDto) {
    await this.throwIfSlugExists(payload.slug)

    return this.prisma.emailTemplate.create({
      data: {
        ...payload,
        slug: payload.slug.toLowerCase()
      }
    })
  }

  findAll(params: EmailTemplateListDto) {
    const where: Prisma.EmailTemplateWhereInput = {}

    if (params.search)
      where.OR = [
        { name: { contains: params.search, mode: 'insensitive' } },
        { slug: { contains: params.search, mode: 'insensitive' } },
        { subject: { contains: params.search, mode: 'insensitive' } },
      ]

    return paginate({
      model: this.prisma.emailTemplate,
      limit: params.limit,
      page: params.page,
      where,
    })
  }

  async findOne(id: string) {
    const emailTemplate = await this.prisma.emailTemplate.findUnique({
      where: { id }
    })

    if (!emailTemplate) throw new NotFoundException("Email template not found")
    return emailTemplate
  }

  async update(id: string, payload: UpdateEmailTemplateDto) {
    await this.findOne(id)

    return this.prisma.emailTemplate.update({
      where: { id },
      data: payload
    })
  }
}
