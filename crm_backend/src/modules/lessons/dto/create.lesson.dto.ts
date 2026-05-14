import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger"
import { IsNumber, IsOptional, IsString } from "class-validator"


export class CreateLessonDto {
    @ApiProperty()
    @IsNumber()
    group_id : number

    @ApiProperty()
    @IsString()
    topic : string

    @ApiProperty()
    @IsString()
    lesson_date: string

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description? : string
}
