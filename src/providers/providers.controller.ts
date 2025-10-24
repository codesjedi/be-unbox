import { Controller, Get, Post, Body, Put, Param, Query, Request } from '@nestjs/common';
import { ProvidersService } from './providers.service';
import { CreateProviderDto } from './dto/create-provider.dto';
import { UpdateProviderDto } from './dto/update-provider.dto';
import { ProviderListDto } from './dto/provider-list.dto';
import { User } from '@prisma/client';
import { PaginationDto } from '@common/dtos/pagination.dto';

@Controller('providers')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) { }

  @Post()
  create(@Body() createProviderDto: CreateProviderDto) {
    return this.providersService.create(createProviderDto);
  }

  @Get()
  findAll(
    @Query() params: ProviderListDto
  ) {
    return this.providersService.findAll(params);
  }

  @Get('changes')
  getChanges(
    @Query() params: PaginationDto
  ) {
    return this.providersService.getChanges(params)
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.providersService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() updateProviderDto: UpdateProviderDto, @Request() req: Request & { user: User }) {
    return this.providersService.update(id, updateProviderDto, req.user);
  }
}
