import { Controller, Post, UseGuards, Req, Body } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';

import { AuthService } from 'src/auth/services/auth.service';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';
import { SignInDto } from '../dtos/sign-in.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('sign-in')
  @IsPublicApi()
  @UseGuards(AuthGuard('local'))
  login(@Body() signInDto: SignInDto) {
    return this.authService.generateJWT(signInDto);
  }
}
