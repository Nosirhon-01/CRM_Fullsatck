import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/core/database/prisma.service';
import { CreateTeacherDto } from './dto/create.dto';
import * as bcrypt from "bcrypt"
import { Status } from '@prisma/client';

@Injectable()
export class TeachersService {
    constructor(private prisma : PrismaService){}

    async getAllTeachers(){
        const teachers = await this.prisma.teacher.findMany({
            where:{
                status:Status.active
            },
            select:{
                id:true,
                first_name:true,
                last_name:true,
                phone:true,
                photo:true,
                email:true,
                address:true,
                groups:{
                    select:{
                        id:true,
                        name:true
                    }
                }
            }
        })

        return {
            success:true,
            data:teachers
        }
    }

    async createTeacher(payload : CreateTeacherDto, filename? : string){

        const existTeacher = await this.prisma.teacher.findFirst({
            where:{
                OR:[
                    {phone:payload.phone},
                    {email:payload.email}
                ]
            }
        })

        if(existTeacher){

            throw new ConflictException()
        }

        const hashPass = await bcrypt.hash(payload.password,10)

        const newTeacher = await this.prisma.teacher.create({
            data:{
                first_name:payload.first_name,
                last_name:payload.last_name,
                photo:filename ?? null,
                phone:payload.phone,
                email:payload.email,
                password:hashPass,
                address:payload.address
            }
        })

        if (payload.group_id) {
            await this.prisma.group.update({
                where: { id: +payload.group_id },
                data: { teacher_id: newTeacher.id }
            });
        }

        return {
            success:true,
            message:"Teacher created",
            data: { id: newTeacher.id }
        }
    }

    async updateTeacher(id: number, payload: Partial<CreateTeacherDto>, filename?: string) {
        const existTeacher = await this.prisma.teacher.findUnique({
            where: { id }
        });

        if (!existTeacher) {
            throw new NotFoundException("Teacher not found");
        }

        let hashPass = existTeacher.password;
        if (payload.password) {
            hashPass = await bcrypt.hash(payload.password, 10);
        }

        const updateData: any = {
            first_name: payload.first_name,
            last_name: payload.last_name,
            photo: filename ?? existTeacher.photo,
            phone: payload.phone,
            email: payload.email,
            password: hashPass,
            address: payload.address
        };

        await this.prisma.teacher.update({
            where: { id },
            data: updateData
        });

        if (payload.group_id) {
            await this.prisma.group.update({
                where: { id: +payload.group_id },
                data: { teacher_id: id }
            });
        }

        return {
            success: true,
            message: "Teacher updated"
        };
    }

    async deleteTeacher(id: number) {
        const existTeacher = await this.prisma.teacher.findUnique({
            where: { id }
        });

        if (!existTeacher) {
            throw new NotFoundException("Teacher not found");
        }

        await this.prisma.teacher.update({
            where: { id },
            data: { status: Status.inactive }
        });

        return {
            success: true,
            message: "Teacher deleted"
        };
    }
}
