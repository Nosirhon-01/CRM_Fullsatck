import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/core/database/prisma.service';
import { CreateStudentDto } from './dto/create.dto';
import * as bcrypt from "bcrypt"
import { Status, StudentStatus } from '@prisma/client';
import { EmailService } from 'src/common/email/email.service';
import { PaginationDto } from './dto/pagination.dto';

@Injectable()
export class StudentsService {
    constructor(
        private prisma : PrismaService,
        private emailService : EmailService
    ){}

    async getMyGroups(currentUser: { id: number }) {
        const student = await this.prisma.student.findUnique({
            where: { id: currentUser.id },
            include: {
                studentGroups: {
                    where: { status: Status.active },
                    include: {
                        groups: {
                            select: {
                                id: true,
                                name: true
                            }
                        }
                    }
                }
            }
        });

        if (!student) {
            return {
                success: true,
                data: [],
                message: "Student profile not found"
            };
        }

        return {
            success: true,
            data: {
                student,
                groups: student.studentGroups.map(sg => sg.groups)
            }
        };
    }

    async getAllStudents(pagination: PaginationDto) {
        const { page, limit } = pagination;
        const students = await this.prisma.student.findMany({
            where: {
                status: {
                    not: StudentStatus.freeze
                }
            },
            select: {
                id: true,
                first_name: true,
                last_name: true,
                phone: true,
                photo: true,
                email: true,
                address: true,
                birth_date: true,
                coin: true,
                status: true,
                created_at: true,
                studentGroups: {
                    where: { status: Status.active },
                    select: {
                        groups: {
                            select: { id: true, name: true }
                        }
                    }
                }
            },
            orderBy: { created_at: 'desc' },
            skip: (limit ? +limit : 10) * (page ? +page - 1 : 0),
            take: limit ? +limit : 10
        })

        const formattedStudents = students.map(s => ({
            ...s,
            groups: s.studentGroups.map(sg => sg.groups)
        }));

        const totalCount = await this.prisma.student.count({
            where: { status: { not: StudentStatus.freeze } }
        });

        return {
            success: true,
            data: formattedStudents,
            totalCount
        }
    }

    async getAll() {
        const students = await this.prisma.student.findMany({
            where: {
                status: StudentStatus.active
            },
            select: {
                id: true,
                first_name: true,
                last_name: true,
                phone: true,
                photo: true,
                email: true,
                address: true,
                birth_date: true,
                coin: true,
                status: true,
                created_at: true,
                studentGroups: {
                    where: { status: Status.active },
                    select: {
                        groups: {
                            select: { id: true, name: true }
                        }
                    }
                }
            },
            orderBy: { first_name: 'asc' }
        });

        return {
            success: true,
            data: students.map(s => ({
                ...s,
                groups: s.studentGroups.map(sg => sg.groups)
            }))
        };
    }

    async createStudent(payload : CreateStudentDto, filename? : string){

        const existStudent = await this.prisma.student.findFirst({
            where:{
                OR:[
                    {phone:payload.phone},
                    {email:payload.email}
                ]
            }
        })

        if(existStudent){

            throw new ConflictException("Telefon yoki email oldin ro'yxatdan o'tgan")
        }

        const hashPass = await bcrypt.hash(payload.password,10)

        const newStudent = await this.prisma.student.create({
            data: {
                first_name: payload.first_name,
                last_name: payload.last_name,
                photo: filename ?? null,
                phone: payload.phone,
                birth_date: new Date(payload.birth_date),
                email: payload.email,
                password: hashPass,
                address: payload.address,
                gender: payload.gender || 'male',
                coin: 0,
                status: StudentStatus.active
            }
        })

        if (payload.group_id) {
            await this.prisma.studentGroup.create({
                data: {
                    student_id: newStudent.id,
                    group_id: +payload.group_id,
                    status: Status.active
                }
            })
        }

        try {
            await this.emailService.sendEmail(payload.email, payload.phone, payload.password)
        } catch (emailError) {
            console.error('Email sending failed:', emailError);
            // We don't throw here to avoid blocking student creation
        }

        return {
            success: true,
            message: "Student created",
            data: { id: newStudent.id }
        }
    }

    async updateStudent(id: number, payload: any, filename?: string) {
        const { group_id, ...updateData } = payload;
        if (updateData.birth_date) updateData.birth_date = new Date(updateData.birth_date);
        if (filename) updateData.photo = filename;
        if (updateData.password) updateData.password = await bcrypt.hash(updateData.password, 10);
        if (updateData.gender) updateData.gender = updateData.gender;

        await this.prisma.student.update({
            where: { id },
            data: updateData
        });

        if (group_id) {
            // Check if already in this group
            const existing = await this.prisma.studentGroup.findFirst({
                where: { student_id: id, group_id: +group_id }
            });
            if (!existing) {
                // For simplicity, we just add to the new group. 
                // Usually we might want to move them or handle multiple groups.
                // The prompt says "Guruh biriktirish", I'll assume adding to the new group if not already there.
                await this.prisma.studentGroup.create({
                    data: {
                        student_id: id,
                        group_id: +group_id,
                        status: Status.active
                    }
                });
            }
        }
        return { success: true, message: "Student updated" };
    }

    async deleteStudent(id: number) {
        await this.prisma.student.update({
            where: { id },
            data: { status: StudentStatus.graduated } // Using graduated as inactive/soft-delete
        });
        return { success: true, message: "Student deactivated" };
    }

    async updateCoin(id: number, amount: number) {
        await this.prisma.student.update({
            where: { id },
            data: {
                coin: {
                    increment: amount
                }
            }
        });
        return { success: true, message: "Coins updated" };
    }
}
