import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
    const password = await bcrypt.hash('benazir99', 10);
    const superadmin = await prisma.user.upsert({
        where: { email: 'yeezyss13@gmail.com' },
        update: {
            password,
            role: Role.SUPERADMIN,
        },
        create: {
            first_name: 'Admin',
            last_name: 'Super',
            password,
            role: Role.SUPERADMIN,
            phone: '998991234567',
            email: 'yeezyss13@gmail.com',
            address: 'Tashkent'
        },
    });
    console.log('Superadmin user created/updated successfully:');
    console.log({ id: superadmin.id, email: superadmin.email, role: superadmin.role });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
