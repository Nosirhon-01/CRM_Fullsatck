import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function run() {
    try {
        console.log("Fetching first group...");
        const group = await prisma.group.findFirst({
            include: { studentGroups: { include: { students: true } } }
        });
        if (!group) throw new Error("No group found");
        console.log("Group id:", group.id);

        console.log("Creating lesson...");
        const lesson = await prisma.lesson.create({
            data: {
                group_id: group.id,
                topic: "Test Topic",
                description: "",
                lesson_date: new Date(),
                teacher_id: null,
                user_id: 1 // default superadmin
            }
        });
        console.log("Lesson created:", lesson);

        if (group.studentGroups.length > 0) {
            console.log("Creating attendances for students:", group.studentGroups.length);
            const attendances = group.studentGroups.map(sg => ({
                lesson_id: lesson.id,
                student_id: sg.students.id,
                isPresent: true,
                teacher_id: null,
                user_id: 1
            }));
            await prisma.attendance.createMany({
                data: attendances
            });
            console.log("Attendance created");
        } else {
            console.log("No students to create attendance for");
        }
    } catch (e) {
        console.error("ERROR CAUGHT:");
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}

run();
