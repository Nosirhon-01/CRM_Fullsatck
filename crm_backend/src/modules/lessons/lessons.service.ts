import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/core/database/prisma.service';
import { CreateLessonDto } from './dto/create.lesson.dto';
import { UpdateLessonDto } from './dto/update.lesson.dto';
import { Role, Status } from '@prisma/client';

@Injectable()
export class LessonsService {
    constructor(private prisma: PrismaService) { }

    private getDayRange(date: Date) {
        const start = new Date(date);
        start.setHours(0, 0, 0, 0);

        const end = new Date(start);
        end.setDate(end.getDate() + 1);

        return { start, end };
    }

    async getGroupLessons(groupId: number) {
        const lessons = await this.prisma.lesson.findMany({
            where: { 
                group_id: groupId,
                status: Status.active
            },
            include: {
                attendances: true,
                homework: true
            },
            orderBy: {
                created_at: 'desc'
            }
        });

        return {
            success: true,
            data: lessons
        };
    }

    async getMyGroupLessons(groupId : number, currentUser : { id : number }){
        const existGroup = await this.prisma.group.findFirst({
            where:{
                id: groupId,
                status : Status.active
            }
        })

        if(!existGroup){
            throw new NotFoundException("Group not found with this id")
        }

        const existGroupStudent = await this.prisma.studentGroup.findFirst({
            where:{
                group_id:groupId,
                student_id:currentUser.id,
                status : Status.active
            }
        })

        if(!existGroupStudent){
            throw new BadRequestException("Group does not belong to this Student")
        }

        const groupLessons = await this.prisma.lesson.findMany({
            where:{
                group_id : groupId,
                status: Status.active
            },
            select:{
                id:true,
                topic:true,
                created_at:true
            }
        })

        return {
            success : true,
            data: groupLessons
        }
    }

    async getAllLessons(){
        const lessons = await this.prisma.lesson.findMany({
            where:{status:"active"}
        })

        return {
            sucess:true,
            data:lessons
        }
    }

    async createLesson(payload: CreateLessonDto, currentUser: { id: number, role: Role }) {

        const existGroup = await this.prisma.group.findFirst({
            where: {
                id: payload.group_id,
                status: Status.active
            }
        })

        if (!existGroup) {
            throw new NotFoundException("Group not found with this id")
        }

        if (currentUser.role == "TEACHER" && existGroup.teacher_id != currentUser.id) {
            throw new ForbiddenException("Bu seni guruhing emas")
        }

        const lessonDate = new Date(payload.lesson_date);
        if (Number.isNaN(lessonDate.getTime())) {
            throw new BadRequestException("Dars sanasi noto'g'ri")
        }

        const { start, end } = this.getDayRange(lessonDate);
        const alreadySavedLesson = await this.prisma.lesson.findFirst({
            where: {
                group_id: payload.group_id,
                status: Status.active,
                lesson_date: {
                    gte: start,
                    lt: end
                },
                attendances: {
                    some: {}
                }
            },
            select: {
                id: true
            }
        })

        if (alreadySavedLesson) {
            throw new BadRequestException("Bu sana uchun davomat allaqachon saqlangan")
        }

        const lesson = await this.prisma.lesson.create({
            data: {
                group_id: payload.group_id,
                topic: payload.topic,
                description: payload.description,
                lesson_date: lessonDate,
                teacher_id: currentUser.role == "TEACHER" ? currentUser.id : null,
                user_id: currentUser.role != "TEACHER" ? currentUser.id : null
            }
        })

        return {
            success: true,
            message: "Lesson created",
            data: lesson
        }
    }

    async updateLesson(id: number, payload: UpdateLessonDto, currentUser: { id: number, role: Role }) {
        const lesson = await this.prisma.lesson.findFirst({
            where: {
                id,
                status: Status.active
            },
            include: {
                groups: true
            }
        })

        if (!lesson) {
            throw new NotFoundException("Dars topilmadi")
        }

        if (currentUser.role == "TEACHER" && lesson.groups.teacher_id != currentUser.id) {
            throw new ForbiddenException("Bu seni guruhing emas")
        }

        const data: {
            topic?: string,
            lesson_date?: Date,
            description?: string
        } = {}

        if (payload.topic !== undefined) {
            const topic = payload.topic.trim();
            if (!topic) {
                throw new BadRequestException("Mavzuni kiriting")
            }
            data.topic = topic;
        }

        if (payload.description !== undefined) {
            data.description = payload.description;
        }

        if (payload.lesson_date !== undefined) {
            const lessonDate = new Date(payload.lesson_date);
            if (Number.isNaN(lessonDate.getTime())) {
                throw new BadRequestException("Dars sanasi noto'g'ri")
            }

            const { start, end } = this.getDayRange(lessonDate);
            const alreadySavedLesson = await this.prisma.lesson.findFirst({
                where: {
                    id: {
                        not: id
                    },
                    group_id: lesson.group_id,
                    status: Status.active,
                    lesson_date: {
                        gte: start,
                        lt: end
                    },
                    attendances: {
                        some: {}
                    }
                },
                select: {
                    id: true
                }
            })

            if (alreadySavedLesson) {
                throw new BadRequestException("Bu sana uchun davomat allaqachon saqlangan")
            }

            data.lesson_date = lessonDate;
        }

        if (!Object.keys(data).length) {
            throw new BadRequestException("Yangilash uchun ma'lumot kiriting")
        }

        const updatedLesson = await this.prisma.lesson.update({
            where: {
                id
            },
            data
        })

        return {
            success: true,
            message: "Lesson updated",
            data: updatedLesson
        }
    }

    async deleteLesson(id: number, currentUser: { id: number, role: Role }) {
        const lesson = await this.prisma.lesson.findFirst({
            where: {
                id,
                status: Status.active
            },
            include: {
                groups: true
            }
        })

        if (!lesson) {
            throw new NotFoundException("Dars topilmadi")
        }

        if (currentUser.role == "TEACHER" && lesson.groups.teacher_id != currentUser.id) {
            throw new ForbiddenException("Bu seni guruhing emas")
        }

        await this.prisma.lesson.update({
            where: {
                id
            },
            data: {
                status: Status.inactive
            }
        })

        return {
            success: true,
            message: "Lesson deleted"
        }
    }
}
