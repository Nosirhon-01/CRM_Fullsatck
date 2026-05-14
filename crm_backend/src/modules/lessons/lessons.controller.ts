import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { LessonsService } from './lessons.service';
import { CreateLessonDto } from './dto/create.lesson.dto';
import { UpdateLessonDto } from './dto/update.lesson.dto';
import { Roles } from 'src/common/decorators/role';
import { Role } from '@prisma/client';
import { AuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/role.guard';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

@ApiBearerAuth()
@Controller('lessons')
export class LessonsController {
    constructor(private readonly lessonService: LessonsService){}

    @ApiOperation({
        summary:`${Role.STUDENT}`
    })
    @UseGuards(AuthGuard,RolesGuard)
    @Roles(Role.STUDENT)
    @Get("my/group/:groupId")
    getMyGroupLessons(
        @Param("groupId", ParseIntPipe) groupId : number,
        @Req() req : Request
    ){
        return this.lessonService.getMyGroupLessons(groupId,req['user'])
    }

    @ApiOperation({
        summary:`${Role.ADMIN}, ${Role.TEACHER}, ${Role.SUPERADMIN}`
    })
    @UseGuards(AuthGuard,RolesGuard)
    @Roles(Role.ADMIN, Role.TEACHER, Role.SUPERADMIN)
    @Get("group/:groupId")
    getGroupLessons(
        @Param("groupId", ParseIntPipe) groupId : number
    ){
        return this.lessonService.getGroupLessons(groupId)
    }


    @ApiOperation({
        summary:`${Role.ADMIN}`
    })
    @UseGuards(AuthGuard,RolesGuard)
    @Roles(Role.ADMIN,Role.SUPERADMIN)
    @Get()
    getAllLessons(){
        return this.lessonService.getAllLessons()
    }

    @ApiOperation({
        summary:`${Role.ADMIN}, ${Role.TEACHER}`
    })
    @UseGuards(AuthGuard,RolesGuard)
    @Roles(Role.ADMIN,Role.TEACHER,Role.SUPERADMIN)
    @Post()
    createLesson(
        @Body() payload : CreateLessonDto,
        @Req() req : Request
    ){
        return this.lessonService.createLesson(payload,req['user'])
    }

    @ApiOperation({
        summary:`${Role.ADMIN}, ${Role.TEACHER}`
    })
    @UseGuards(AuthGuard,RolesGuard)
    @Roles(Role.ADMIN,Role.TEACHER,Role.SUPERADMIN)
    @Patch(":id")
    updateLesson(
        @Param("id", ParseIntPipe) id: number,
        @Body() payload: UpdateLessonDto,
        @Req() req: Request
    ){
        return this.lessonService.updateLesson(id,payload,req['user'])
    }

    @ApiOperation({
        summary:`${Role.ADMIN}, ${Role.TEACHER}`
    })
    @UseGuards(AuthGuard,RolesGuard)
    @Roles(Role.ADMIN,Role.TEACHER,Role.SUPERADMIN)
    @Delete(":id")
    deleteLesson(
        @Param("id", ParseIntPipe) id: number,
        @Req() req: Request
    ){
        return this.lessonService.deleteLesson(id,req['user'])
    }
}
