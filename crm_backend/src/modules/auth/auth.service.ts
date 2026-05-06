import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from 'src/core/database/prisma.service';
import { LoginDto } from './dto/login.dto';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
    constructor(
        private prisma: PrismaService,
        private jwtService: JwtService 
    ) { }

    async userLogin(payload: LoginDto) {
        if (!payload.email) {
            throw new UnauthorizedException('Email kiriting')
        }

        const existUser = await this.prisma.user.findFirst({
            where: {
                email: payload.email
            }
        })

        if (!existUser) {
            throw new UnauthorizedException("Email yoki parol noto'g'ri")
        }
        const isMatch = await bcrypt.compare(payload.password, existUser.password)
        if (!isMatch) {
            throw new UnauthorizedException("Email yoki parol noto'g'ri")
        }

        return {
            success: true,
            message: "You're logged",
            accessToken: this.jwtService.sign({ id: existUser.id, email: existUser.email, role: existUser.role }),
            user: {
                id: existUser.id,
                email: existUser.email,
                role: existUser.role,
                first_name: existUser.first_name,
                last_name: existUser.last_name
            }
        }
    }

    async userRegister(payload: RegisterDto) {
        const exists = await this.prisma.user.findFirst({
            where: {
                email: payload.email
            }
        })

        if (exists) {
            throw new ConflictException('Bu email allaqachon ro\'yxatdan o\'tgan')
        }

        const hashPass = await bcrypt.hash(payload.password, 10)
        const user = await this.prisma.user.create({
            data: {
                first_name: payload.first_name,
                last_name: payload.last_name || payload.first_name,
                email: payload.email,
                phone: payload.phone || '',
                address: payload.address || 'Manzil kiritilmagan',
                password: hashPass,
                role: Role.ADMIN
            }
        })

        return {
            success: true,
            message: "Ro'yxatdan o'tish muvaffaqiyatli",
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                first_name: user.first_name,
                last_name: user.last_name
            }
        }
    }

}
