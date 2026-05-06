import { Controller, Post } from "@nestjs/common";
import { PrismaService } from "src/core/database/prisma.service";
import * as bcrypt from "bcrypt";
import { Role } from "@prisma/client";

@Controller("init")
export class InitController {
  constructor(private prisma: PrismaService) {}

  @Post("seed")
  async seedDatabase() {
    try {
      // Check if any users exist
      const userCount = await this.prisma.user.count();
      
      if (userCount === 0) {
        const password = await bcrypt.hash("benazir99", 10);
        
        const user = await this.prisma.user.create({
          data: {
            first_name: "Admin",
            last_name: "Super",
            password,
            role: Role.SUPERADMIN,
            phone: "998991234567",
            email: "yeezyss13@gmail.com",
            address: "Tashkent",
          },
        });
        
        return {
          success: true,
          message: "Database seeded successfully",
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
          },
        };
      } else {
        return {
          success: false,
          message: "Database already seeded",
        };
      }
    } catch (error) {
      return {
        success: false,
        message: error.message,
      };
    }
  }
}
