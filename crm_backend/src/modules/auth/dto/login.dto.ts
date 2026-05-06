import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger"
import { IsEmail, IsNotEmpty, IsOptional, IsString } from "class-validator"

export class LoginDto {
    @ApiProperty({example:"[EMAIL_ADDRESS]"})
    @IsEmail()
    @IsNotEmpty()
    email: string

    @ApiPropertyOptional({example:"[PASSWORD]"})
    @IsString()
    @IsNotEmpty()
    password: string
}