import {
  Controller,
  Post,
  UseGuards,
  Req,
  Body,
  Request,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';

import { AuthService } from 'src/auth/services/auth.service';
import { IsPublicApi } from 'src/auth/decorators/public-api.decorator';
import { SignInDto } from '../dtos/sign-in.dto';
import { SignInResponseDto } from '../dtos/sign-in-response.dto';
import { JwtRefreshGuard } from '../guard/jwt-refrest.guard';
import { LogoutResponseDto } from '../dtos/logout-response.dto';
import { SignUpDto } from '../dtos/sign-up.dto';
import { SignUpResponseDto } from '../dtos/sign-up-response.dto';
import { User } from '@prisma/client';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('sign-in')
  @IsPublicApi()
  @UseGuards(AuthGuard('local'))
  @ApiResponse({ status: 200, type: SignInResponseDto })
  login(@Body() signInDto: SignInDto) {
    return this.authService.generateJWT(signInDto);
  }

  @Post('sign-up')
  @IsPublicApi()
  @ApiResponse({ status: 201, type: SignUpResponseDto })
  async signUp(@Body() signUpDto: SignUpDto) {
    return this.authService.signUp(signUpDto);
  }

  @Post('forgot-password')
  @IsPublicApi()
  async forgotPassword(@Body() forgotPasswordDto: { email: string }) {
    await this.authService.forgotPassword(forgotPasswordDto.email);
    return {
      message:
        'Si existe una cuenta con ese correo, recibirás un código de recuperación.',
    };
  }

  @Post('validate-otp')
  @IsPublicApi()
  async validateOtp(@Body() validateOtpDto: { email: string; otp: string }) {
    return this.authService.validateOtp(
      validateOtpDto.email,
      validateOtpDto.otp,
    );
  }

  @Put('reset-password')
  async resetPassword(
    @Request() req: Request & { user: User },
    @Body() resetPasswordDto: { password: string },
  ) {
    const userId = req.user.id;

    await this.authService.resetPassword(userId, resetPasswordDto.password);
    return { message: 'Contraseña actualizada correctamente.' };
  }

  @Post('refresh')
  @IsPublicApi()
  @ApiBearerAuth('refresh-token')
  @UseGuards(JwtRefreshGuard)
  @ApiResponse({ status: 200, type: SignInResponseDto })
  async refreshToken(@Req() req) {
    return this.authService.refreshToken(req.user);
  }

  @Post('logout')
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 200, type: LogoutResponseDto })
  async logout(@Req() req) {
    await this.authService.logout(req.user.id);
    return { message: 'Logged out successfully' };
  }
}
