import { ApiPropertyOptional } from "@nestjs/swagger"
import { IsOptional, IsString } from "class-validator"

export class UpdateLessonDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    topic?: string

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    lesson_date?: string

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    description?: string
}
