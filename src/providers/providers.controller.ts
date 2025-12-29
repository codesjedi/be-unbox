import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Query,
  Request,
} from '@nestjs/common';
import { ProvidersService } from './providers.service';
import { CreateProviderDto } from './dto/create-provider.dto';
import { UpdateProviderDto } from './dto/update-provider.dto';
import { ProviderListDto } from './dto/provider-list.dto';
import { User } from '@prisma/client';
import { PaginationDto } from '@common/dtos/pagination.dto';
import { RequirePermissions } from 'src/auth/decorators/require-permission.decorator';
import { Permissions } from 'src/auth/types/permissions.enum';

@Controller('providers')
export class ProvidersController {
  constructor(private readonly providersService: ProvidersService) {}

  @Post()
  @RequirePermissions(Permissions.PROVIDER_CREATE)
  create(@Body() createProviderDto: CreateProviderDto) {
    return this.providersService.create(createProviderDto);
  }

  @Get()
  @RequirePermissions(Permissions.PACKAGE_CREATE)
  findAll(
    @Query() params: ProviderListDto,
    @Request() req: Request & { user: User },
  ) {
    return this.providersService.findAll(params, req.user);
  }

  @Get('changes')
  @RequirePermissions(Permissions.PROVIDER_GET)
  getChanges(@Query() params: PaginationDto) {
    return this.providersService.getChanges(params);
  }

  @Get(':id')
  @RequirePermissions(Permissions.PROVIDER_GET)
  findOne(
    @Param('id') id: string,
    @Request() req: Request & { user: User },
  ) {
    return this.providersService.findOne(id, req.user);
  }

  @Put(':id')
  @RequirePermissions(Permissions.PROVIDER_UPDATE)
  update(
    @Param('id') id: string,
    @Body() updateProviderDto: UpdateProviderDto,
    @Request() req: Request & { user: User },
  ) {
    return this.providersService.update(id, updateProviderDto, req.user);
  }
}
