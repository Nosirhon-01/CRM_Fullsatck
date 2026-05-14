import { ApiProperty } from "@nestjs/swagger"
import { IsDateString, IsEmail, IsEnum, IsMobilePhone, IsOptional, IsString } from "class-validator"
import { Gender } from "@prisma/client"


export class CreateStudentDto {
    @ApiProperty()
    @IsString()
    first_name: string

    @ApiProperty()
    @IsString()
    last_name: string

    @ApiProperty()
    @IsString()
    password: string

    @ApiProperty()
    @IsMobilePhone()
    phone: string

    @ApiProperty()
    @IsEmail()
    email: string

    @ApiProperty()
    @IsDateString()
    birth_date: string

    @ApiProperty()
    @IsString()
    address: string

    @ApiProperty({ enum: Gender, required: false })
    @IsOptional()
    @IsEnum(Gender)
    gender?: Gender

    @ApiProperty({ required: false })
    @IsOptional()
    group_id?: number
}