import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/core/database/prisma.service';
import { CreateGroupDto } from './dto/create.dto';
import { Status, GroupStatus } from '@prisma/client';
import { filterDto } from './dto/search';

@Injectable()
export class GroupsService {
    constructor(private prisma: PrismaService) { }

    async getAll() {
        const groups = await this.prisma.group.findMany({
            where: {
                status: GroupStatus.active
            },
            select: {
                id: true,
                status: true,
                name: true,
                max_student: true,
                start_date: true,
                start_time: true,
                week_day: true,
                courses: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                rooms: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                teachers: {
                    select: {
                        id: true,
                        first_name: true,
                        last_name: true
                    }
                }
            }
        });

        return {
            success: true,
            data: groups
        };
    }

    async findOne(id: number) {
        const group = await this.prisma.group.findUnique({
            where: { id },
            include: {
                courses: true,
                rooms: true,
                teachers: true,
                studentGroups: {
                    include: {
                        students: true
                    }
                }
            }
        });

        if (!group) {
            throw new NotFoundException("Group not found");
        }

        return {
            success: true,
            data: {
                ...group,
                students: group.studentGroups.map(sg => sg.students)
            }
        };
    }

    async getGroupOne(groupId: number) {
        const existGroup = await this.prisma.group.findFirst({
            where: {
                id: groupId,
                status: Status.active
            }
        })

        if (!existGroup) {
            throw new NotFoundException("Group not found with this id")
        }

        const groupStudents = await this.prisma.studentGroup.findMany({
            where: {
                group_id: groupId,
                status: Status.active
            },
            select: {
                students: {
                    select: {
                        id: true,
                        first_name: true,
                        last_name: true,
                        phone: true,
                        email: true,
                        photo: true,
                        birth_date: true,
                        created_at: true
                    }
                }
            }
        })

        const dataFormatter = groupStudents.map(el => el.students)

        return {
            success: true,
            data: dataFormatter
        }
    }

    async getAllGroups(search:filterDto) {
        const {groupName,max_student} = search
        let searchWhere = {
            status: GroupStatus.active,
        }

        if(groupName){
            searchWhere["name"] = groupName
        }
        if(max_student){
            searchWhere["max_student"] = +max_student
        }

        const groups = await this.prisma.group.findMany({
            where:searchWhere,
            select: {
                id: true,
                status: true,
                name: true,
                max_student: true,
                start_date: true,
                start_time: true,
                week_day: true,
                courses: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                rooms: {
                    select: {
                        id: true,
                        name: true
                    }
                },
                teachers: {
                    select: {
                        id: true,
                        first_name: true
                    }
                }
            }
        })

        return {
            success: true,
            data: groups
        }
    }

    async createGroup(payload: CreateGroupDto) {

    const timeToMinutes = (time: string) => {
        const [h, m] = time.split(":").map(Number);
        return h * 60 + m;
    };

    const existRoom = await this.prisma.room.findFirst({
        where: {
            id: payload.room_id
        }
    });

    if (!existRoom) {
        throw new NotFoundException("Room is not found with this id");
    }

    const existCourse = await this.prisma.course.findFirst({
        where: {
            id: payload.course_id,
            status: Status.active
        }
    });

    if (!existCourse) {
        throw new NotFoundException("Course is not found or inactive with this id");
    }

    const existTeacher = await this.prisma.teacher.findFirst({
        where: {
            id: payload.teacher_id,
            status: Status.active
        }
    });

    if (!existTeacher) {
        throw new NotFoundException("Teacher is not found with this id");
    }

    const existGroup = await this.prisma.group.findUnique({
        where: { name: payload.name }
    });

    if (existGroup) {
        throw new ConflictException("Group already exists");
    }

    const startNew = timeToMinutes(payload.start_time);
    const endNew = startNew + existCourse.duration_hours * 60;

    const roomGroups = await this.prisma.group.findMany({
        where: {
            room_id: payload.room_id,
            status: Status.active
        },
        select: {
            start_time: true,
            courses: {
                select: {
                    duration_hours: true
                }
            }
        }
    });

    const isRoomBusy = roomGroups.some(el => {
        const start = timeToMinutes(el.start_time);
        const end = start + el.courses.duration_hours * 60;

        return start < endNew && end > startNew;
    });

    if (isRoomBusy) {
        throw new ConflictException("Room is busy at this time");
    }

    const newGroup = await this.prisma.group.create({
        data: {
            name: payload.name,
            description: payload.description,
            course_id: payload.course_id,
            teacher_id: payload.teacher_id,
            room_id: payload.room_id,
            start_date: new Date(payload.start_date),
            week_day: payload.week_day,
            start_time: payload.start_time,
            max_student: payload.max_student
        }
    });

    if (payload.student_ids && payload.student_ids.length > 0) {
        await this.prisma.studentGroup.createMany({
            data: payload.student_ids.map(studentId => ({
                student_id: studentId,
                group_id: newGroup.id,
                status: Status.active
            }))
        });
    }

    return {
        success: true,
        message: "Group created successfully",
        data: newGroup
    };
}

    async updateGroup(id: number, payload: any) {
        const existGroup = await this.prisma.group.findUnique({ where: { id } });
        if (!existGroup) throw new NotFoundException("Group not found");

        const timeToMinutes = (time: string) => {
            const [h, m] = time.split(":").map(Number);
            return h * 60 + m;
        };

        // Check name uniqueness if changed
        if (payload.name && payload.name !== existGroup.name) {
            const nameConflict = await this.prisma.group.findUnique({ where: { name: payload.name } });
            if (nameConflict) throw new ConflictException("Group name already exists");
        }

        // Room availability check
        const roomId = payload.room_id || existGroup.room_id;
        const startTime = payload.start_time || existGroup.start_time;
        const courseId = payload.course_id || existGroup.course_id;

        const course = await this.prisma.course.findUnique({ where: { id: courseId } });
        if (!course) throw new NotFoundException("Course not found");

        const startNew = timeToMinutes(startTime);
        const endNew = startNew + course.duration_hours * 60;

        const roomGroups = await this.prisma.group.findMany({
            where: {
                room_id: roomId,
                status: Status.active,
                id: { not: id } // Exclude current group
            },
            select: {
                start_time: true,
                courses: { select: { duration_hours: true } }
            }
        });

        const isRoomBusy = roomGroups.some(el => {
            const start = timeToMinutes(el.start_time);
            const end = start + el.courses.duration_hours * 60;
            return start < endNew && end > startNew;
        });

        if (isRoomBusy) throw new ConflictException("Room is busy at this time");

        const updatedGroup = await this.prisma.group.update({
            where: { id },
            data: {
                name: payload.name,
                description: payload.description,
                course_id: payload.course_id ? +payload.course_id : undefined,
                teacher_id: payload.teacher_id ? +payload.teacher_id : undefined,
                room_id: payload.room_id ? +payload.room_id : undefined,
                start_date: payload.start_date ? new Date(payload.start_date) : undefined,
                week_day: payload.week_day,
                start_time: payload.start_time,
                max_student: payload.max_student ? +payload.max_student : undefined
            }
        });

        if (payload.student_ids) {
            // Simple replace strategy for students
            await this.prisma.studentGroup.deleteMany({ where: { group_id: id } });
            if (payload.student_ids.length > 0) {
                await this.prisma.studentGroup.createMany({
                    data: payload.student_ids.map(studentId => ({
                        student_id: studentId,
                        group_id: id,
                        status: Status.active
                    }))
                });
            }
        }

        return {
            success: true,
            message: "Group updated successfully",
            data: updatedGroup
        };
    }

    async resetAllStudentGroups() {
        await this.prisma.studentGroup.deleteMany({});
        return { success: true, message: "All students removed from all groups" };
    }

    async deleteGroup(id: number) {
        const existGroup = await this.prisma.group.findUnique({ where: { id } });
        if (!existGroup) throw new NotFoundException("Group not found");

        await this.prisma.group.update({
            where: { id },
            data: { status: GroupStatus.unactivated }
        });

        return { success: true, message: "Group deactivated" };
    }

    async assignTeacherToGroup(groupId: number, teacherId: number) {
        const group = await this.prisma.group.findUnique({ where: { id: groupId } });
        if (!group) throw new NotFoundException("Group not found");

        const teacher = await this.prisma.teacher.findUnique({ where: { id: teacherId } });
        if (!teacher) throw new NotFoundException("Teacher not found");

        await this.prisma.group.update({
            where: { id: groupId },
            data: { teacher_id: teacherId }
        });

        return { success: true, message: "Teacher assigned to group" };
    }

    async toggleStatus(id: number) {
        const group = await this.prisma.group.findUnique({ where: { id } });
        if (!group) throw new NotFoundException("Group not found");

        const newStatus = group.status === GroupStatus.active ? GroupStatus.unactivated : GroupStatus.active;

        const updatedGroup = await this.prisma.group.update({
            where: { id },
            data: { status: newStatus }
        });

        return {
            success: true,
            message: `Group status changed to ${newStatus}`,
            data: updatedGroup
        };
    }

}
