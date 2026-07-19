import { Controller, Post, Body, HttpCode, HttpStatus } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, MinLength, IsString } from "class-validator";

export class RegisterDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8, { message: "Password must be at least 8 characters long." })
  password: string;

  @IsString()
  @IsNotEmpty()
  businessName: string;
}

export class LoginDto {
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}

@ApiTags("Authentication")
@Controller("api/auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Register a new merchant" })
  @ApiResponse({
    status: 201,
    description: "Merchant successfully created and ledger initialized.",
  })
  @ApiResponse({ status: 400, description: "Email already registered." })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto.email, dto.password, dto.businessName);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Merchant JWT Login" })
  @ApiResponse({
    status: 200,
    description: "JWT Access Token & Refresh token issued.",
  })
  @ApiResponse({ status: 401, description: "Invalid email or password." })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Refresh JWT Access Token" })
  @ApiResponse({ status: 200, description: "New JWT Access Token issued." })
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto.refreshToken);
  }
}
