import { Body, Controller, Post } from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService : AuthService){}

    @Post("login")
    userLogin(@Body() payload : LoginDto){
        return this.authService.userLogin(payload)
    }

    @Post('register')
    userRegister(@Body() payload: RegisterDto) {
        return this.authService.userRegister(payload)
    }
}
